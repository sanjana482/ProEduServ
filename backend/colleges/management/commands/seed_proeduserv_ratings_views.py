"""
ProEduServ Management Command: seed_proeduserv_ratings_views
------------------------------------------------------------
State-wise & fee-wise random ratings, reviews, and views seeder for ProEduServ.

Fee Tier Rules (applied state-wise):
  - Affordable (lowest fees) : Rating 4.0 - 5.0 | High reviews & high extra_views
  - Average    (medium fees) : Rating 2.5 - 3.9 | Medium reviews & medium extra_views
  - Elite      (highest fees): Rating 1.6 - 2.4 (strictly below 2.5) | Lower reviews & extra_views

IMPORTANT:
  - Seeded views are written ONLY to `extra_views` (never overwriting real `view_count`),
    so real visitor views continue counting on top: total_views = view_count + extra_views.

Usage examples:
  # Seed ALL Engineering & Management colleges across ALL states (state-wise):
  python manage.py seed_proeduserv_ratings_views --all --sections engineering management

  # Seed specific state(s) only:
  python manage.py seed_proeduserv_ratings_views --state "Maharashtra" "Karnataka" --sections engineering management

  # Preview without saving:
  python manage.py seed_proeduserv_ratings_views --all --sections engineering management --dry-run

  # Optional: include BoardingSchool too:
  python manage.py seed_proeduserv_ratings_views --all --include-boarding
"""

import random
from collections import defaultdict
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import Q

from colleges.models import BoardingSchool, College


class Command(BaseCommand):
    help = (
        "Bulk-assign random ratings, extra_reviews, and extra_views state-wise based on "
        "fee tiers (Affordable 4.0-5.0, Average 2.5-3.9, Elite <2.5) while keeping real view_count intact."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--state",
            nargs="+",
            type=str,
            help='One or more state names (case-insensitive), e.g. --state "Maharashtra" "Karnataka"',
        )
        parser.add_argument(
            "--all",
            action="store_true",
            help="Update records across ALL states in the database.",
        )
        parser.add_argument(
            "--sections",
            nargs="+",
            type=str,
            default=["engineering", "management"],
            help='College sections to update (default: engineering management). Pass "all" for all colleges.',
        )
        parser.add_argument(
            "--include-boarding",
            action="store_true",
            help="Also seed BoardingSchool records (off by default so only Engineering & Management colleges are seeded).",
        )
        parser.add_argument(
            "--mode",
            choices=["percentile", "fixed"],
            default="percentile",
            help="Fee classification mode per state: 'percentile' (lowest/mid/highest third per state, default) or 'fixed' thresholds.",
        )
        parser.add_argument(
            "--affordable-max",
            type=int,
            default=150000,
            help="Fixed-mode fallback max annual fee (INR) for Affordable tier (default: 150000).",
        )
        parser.add_argument(
            "--average-max",
            type=int,
            default=400000,
            help="Fixed-mode fallback max annual fee (INR) for Average tier (default: 400000).",
        )
        parser.add_argument(
            "--only-empty",
            action="store_true",
            help="Only update records that currently have 0 extra_reviews and 0 extra_views.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Preview per-state tier counts and samples without writing to DB.",
        )

    def _get_college_fee(self, obj: College) -> int:
        fees = []
        # 1) CollegeFee rows (annual_fee_min_inr, annual_fee_max_inr, total_fee_min_inr)
        try:
            for f in obj.fees.all():
                for attr in ("annual_fee_min_inr", "annual_fee_max_inr"):
                    v = getattr(f, attr, None)
                    if v and int(v) > 0:
                        fees.append(int(v))
                        break
                else:
                    tv = getattr(f, "total_fee_min_inr", None) or getattr(f, "total_fee_max_inr", None)
                    if tv and int(tv) > 0:
                        fees.append(int(tv))
        except Exception:
            pass

        # 2) CollegeCourse rows (fee_min_inr, fee_max_inr)
        if not fees:
            try:
                for c in obj.courses.all():
                    for attr in ("fee_min_inr", "fee_max_inr"):
                        v = getattr(c, attr, None)
                        if v and int(v) > 0:
                            fees.append(int(v))
                            break
            except Exception:
                pass

        return min(fees) if fees else 0

    def _get_boarding_fee(self, obj: BoardingSchool) -> int:
        for attr in ("annual_fee_min_inr", "annual_fee_max_inr"):
            v = getattr(obj, attr, None)
            if v and int(v) > 0:
                return int(v)
        try:
            vals = []
            for f in obj.fees.all():
                for attr in ("amount_min_inr", "amount_max_inr"):
                    v = getattr(f, attr, None)
                    if v and int(v) > 0:
                        vals.append(int(v))
                        break
            if vals:
                return min(vals)
        except Exception:
            pass
        return 0

    def _tier_values(self, tier: str):
        if tier == "affordable":
            rating = round(random.uniform(4.0, 5.0), 1)
            reviews = random.randint(45, 180)
            views = random.randint(1200, 5500)
        elif tier == "average":
            rating = round(random.uniform(2.5, 3.9), 1)
            reviews = random.randint(15, 65)
            views = random.randint(400, 1600)
        else:
            # Elite (highest fees): strictly below 2.5
            rating = round(random.uniform(1.6, 2.4), 1)
            reviews = random.randint(5, 28)
            views = random.randint(120, 550)
        return rating, reviews, views

    def _classify_state_group(self, items_with_fees, mode: str, affordable_max: int, average_max: int):
        """
        Classifies records inside one state into ('affordable' | 'average' | 'elite').
        In percentile mode (when >=3 records have non-zero fees in the state), divides
        fee-bearing institutions into lowest 1/3 (affordable), middle 1/3 (average),
        and highest 1/3 (elite). Records with fee==0 follow fixed fallback or affordable.
        """
        non_zero = sorted(fee for _, fee in items_with_fees if fee > 0)
        use_pct = mode == "percentile" and len(non_zero) >= 3 and non_zero[0] < non_zero[-1]

        if use_pct:
            low_cut = non_zero[len(non_zero) // 3]
            high_cut = non_zero[(2 * len(non_zero)) // 3]
            if low_cut == high_cut:
                low_cut = non_zero[0]
                high_cut = non_zero[-1]
        else:
            low_cut = affordable_max
            high_cut = average_max

        classified = []
        for idx, (obj, fee) in enumerate(items_with_fees):
            if fee <= 0:
                # No fee recorded yet -> distribute deterministically with bias toward affordable/average
                tier = "affordable" if (idx % 3 == 0) else ("average" if (idx % 3 == 1) else "elite")
            elif fee <= low_cut:
                tier = "affordable"
            elif fee <= high_cut:
                tier = "average"
            else:
                tier = "elite"
            classified.append((obj, fee, tier))
        return classified

    def _seed_queryset(self, model, qs, fee_fn, mode, affordable_max, average_max, only_empty, dry_run):
        records = list(qs)
        if not records:
            self.stdout.write(self.style.WARNING(f"[{model.__name__}] No matching records found."))
            return

        by_state = defaultdict(list)
        for obj in records:
            if only_empty and (int(getattr(obj, "extra_reviews", 0) or 0) > 0 or int(getattr(obj, "extra_views", 0) or 0) > 0):
                continue
            st_key = (getattr(obj, "state", "") or "Unspecified").strip() or "Unspecified"
            by_state[st_key].append((obj, fee_fn(obj)))

        if not by_state:
            self.stdout.write(self.style.WARNING(f"[{model.__name__}] All matching records already populated (--only-empty)."))
            return

        to_update = []
        totals = {"affordable": 0, "average": 0, "elite": 0}
        samples = []

        self.stdout.write(f"\n=== {model.__name__} State-Wise Breakdown ({len(by_state)} states) ===")
        for state_name in sorted(by_state.keys()):
            group = by_state[state_name]
            classified = self._classify_state_group(group, mode, affordable_max, average_max)
            st_counts = {"affordable": 0, "average": 0, "elite": 0}
            for obj, fee, tier in classified:
                rating_val, reviews_val, views_val = self._tier_values(tier)
                obj.rating = rating_val
                obj.manual_rating = rating_val
                obj.extra_reviews = reviews_val
                # IMPORTANT: Only set extra_views; NEVER overwrite real view_count!
                obj.extra_views = views_val
                to_update.append(obj)
                st_counts[tier] += 1
                totals[tier] += 1
                if len(samples) < 9:
                    samples.append((obj.name, state_name, fee, tier, rating_val, reviews_val, views_val, int(obj.view_count or 0)))

            self.stdout.write(
                f"  {state_name:24s} | Total: {len(classified):4d} | "
                f"Affordable(4.0-5.0): {st_counts['affordable']:3d} | "
                f"Average(2.5-3.9): {st_counts['average']:3d} | "
                f"Elite(<2.5): {st_counts['elite']:3d}"
            )

        self.stdout.write(
            f"\nTotals -> Updated: {len(to_update)} | Affordable: {totals['affordable']} | "
            f"Average: {totals['average']} | Elite: {totals['elite']}"
        )
        self.stdout.write("Sample records:")
        for name, st, fee, tier, r, rev, ev, rv in samples:
            self.stdout.write(
                f"  - {name} ({st}) | Fee: ₹{fee:,} | Tier: {tier:10s} | "
                f"Rating: {r} | Reviews: {rev} | Extra Views: {ev} (+ Real Views: {rv} = {ev + rv})"
            )

        if dry_run:
            self.stdout.write(self.style.WARNING("[DRY RUN] No database changes saved."))
            return

        with transaction.atomic():
            model.objects.bulk_update(
                to_update,
                ["rating", "manual_rating", "extra_reviews", "extra_views"],
                batch_size=500,
            )
        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully updated {len(to_update)} {model.__name__} records (real view_count preserved)!"
            )
        )

    def handle(self, *args, **options):
        states = options.get("state")
        apply_all = options.get("all")
        sections = [s.strip().lower() for s in (options.get("sections") or []) if s.strip()]
        include_boarding = options.get("include_boarding")
        mode = options.get("mode") or "percentile"
        affordable_max = options["affordable_max"]
        average_max = options["average_max"]
        only_empty = options["only_empty"]
        dry_run = options["dry_run"]

        if not states and not apply_all:
            raise CommandError('Pass --all for all states or --state "Maharashtra" "Karnataka" for specific states.')

        # 1. Engineering & Management Colleges
        c_qs = College.objects.all().prefetch_related("courses", "fees")
        if states:
            sq = Q()
            for st in states:
                sq |= Q(state__iexact=st.strip())
            c_qs = c_qs.filter(sq)

        colleges_all = list(c_qs)
        if sections and "all" not in sections:
            filtered = []
            want = set(sections)
            for c in colleges_all:
                c_secs = {str(x).strip().lower() for x in (c.sections or [])}
                c_streams = {str(x).strip().lower() for x in (c.streams or [])}
                if (c_secs & want) or any(w in s for w in want for s in c_streams):
                    filtered.append(c)
            colleges_all = filtered

        self._seed_queryset(
            model=College,
            qs=colleges_all,
            fee_fn=self._get_college_fee,
            mode=mode,
            affordable_max=affordable_max,
            average_max=average_max,
            only_empty=only_empty,
            dry_run=dry_run,
        )

        # 2. Optional Boarding Schools
        if include_boarding:
            b_qs = BoardingSchool.objects.all().prefetch_related("fees")
            if states:
                sq = Q()
                for st in states:
                    sq |= Q(state__iexact=st.strip())
                b_qs = b_qs.filter(sq)
            self._seed_queryset(
                model=BoardingSchool,
                qs=b_qs,
                fee_fn=self._get_boarding_fee,
                mode=mode,
                affordable_max=affordable_max,
                average_max=average_max,
                only_empty=only_empty,
                dry_run=dry_run,
            )

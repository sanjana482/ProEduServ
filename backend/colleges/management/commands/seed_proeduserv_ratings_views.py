"""
Django management command for ProEduServ to bulk-populate randomized ratings,
review counts, and view counts state-wise across Institutions (Boarding Schools)
and Colleges (Engineering / Management) based on annual fee tiers.

Fee Tiers (customizable via CLI flags):
  - Affordable (fee <= affordable_max)            -> Rating: 4.0 to 5.0
  - Average    (affordable_max < fee <= avg_max)  -> Rating: 2.0 to 3.9
  - Elite      (fee > avg_max)                    -> Rating: 1.5 to 2.8 (below 2.9)

Auto-detects your ProEduServ models (Institution, College, School) and their
exact field names (rating, reviews_count / reviews, views_count / views /
manual_views_boost, and direct or course-level annual fees).

Usage examples:
  1) Dry-run preview for Maharashtra (no DB changes):
     python manage.py seed_proeduserv_ratings_views --state "Maharashtra" --dry-run

  2) Apply to Maharashtra:
     python manage.py seed_proeduserv_ratings_views --state "Maharashtra"

  3) Apply to multiple states:
     python manage.py seed_proeduserv_ratings_views --state "Maharashtra" "Karnataka" "Rajasthan"

  4) Apply to ALL states in ProEduServ:
     python manage.py seed_proeduserv_ratings_views --all

  5) Custom fee limits (in INR):
     python manage.py seed_proeduserv_ratings_views --all --affordable-max 200000 --average-max 500000
"""

import random
from decimal import Decimal
from django.apps import apps
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import Q


TARGET_MODEL_NAMES = {"institution", "college", "school", "boardingschool"}


class Command(BaseCommand):
    help = (
        "Bulk-assign random ratings, review counts, and view counts state-wise "
        "in ProEduServ based on annual fee tiers (Affordable / Average / Elite)."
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
            "--model",
            type=str,
            default="",
            help="Optional: target only one model name (e.g. Institution or College).",
        )
        parser.add_argument(
            "--affordable-max",
            type=int,
            default=150000,
            help="Max annual fee (INR) for Affordable tier (default: 150000 -> Rating 4.0–5.0).",
        )
        parser.add_argument(
            "--average-max",
            type=int,
            default=400000,
            help="Max annual fee (INR) for Average tier (default: 400000 -> Rating 2.0–3.9; above is Elite < 2.9).",
        )
        parser.add_argument(
            "--only-empty",
            action="store_true",
            help="Only update records that currently have 0 reviews and 0 views.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Preview tier counts and sample updates without saving to the database.",
        )

    def _discover_models(self, only_model: str):
        """Finds ProEduServ Institution / College models automatically across installed apps."""
        found = []
        only_norm = (only_model or "").strip().lower()
        for model in apps.get_models():
            name_lower = model.__name__.lower()
            if only_norm:
                if name_lower == only_norm:
                    found.append(model)
            elif name_lower in TARGET_MODEL_NAMES:
                field_names = {f.name for f in model._meta.get_fields() if hasattr(f, "name")}
                # Confirm it looks like a listing entity (has name + state)
                if "name" in field_names and "state" in field_names:
                    found.append(model)
        return found

    def _get_effective_fee(self, obj) -> int:
        """Extracts annual fee from direct fields or related courses."""
        for attr in (
            "annual_fee",
            "annualFee",
            "fee",
            "fees",
            "min_fee",
            "fee_min",
            "feeMin",
            "tuition_fee",
            "max_fee",
            "feeMax",
        ):
            val = getattr(obj, attr, None)
            if val is not None:
                try:
                    num = int(float(val))
                    if num > 0:
                        return num
                except (TypeError, ValueError):
                    continue

        # Fallback: check related courses (common for ProEduServ colleges/institutions)
        for rel_name in ("courses", "course_set", "programs", "fee_components"):
            rel = getattr(obj, rel_name, None)
            if rel is not None and hasattr(rel, "all"):
                try:
                    fees = []
                    for c in rel.all():
                        for f_attr in ("annual_fee", "annualFee", "fee", "fees", "amount"):
                            v = getattr(c, f_attr, None)
                            if v is not None:
                                try:
                                    n = int(float(v))
                                    if n > 0:
                                        fees.append(n)
                                        break
                                except (TypeError, ValueError):
                                    continue
                    if fees:
                        return min(fees)
                except Exception:
                    continue

        return 0

    def _generate_tier_values(self, fee: int, affordable_max: int, average_max: int):
        """
        Generates random (tier, rating, reviews_count, views_count)
        matching the requested fee-to-rating rules.
        """
        if fee <= affordable_max:
            tier = "affordable"
            rating = round(random.uniform(4.0, 5.0), 1)
            reviews_val = random.randint(25, 120)
            views_val = random.randint(800, 4500)
        elif fee <= average_max:
            tier = "average"
            rating = round(random.uniform(2.0, 3.9), 1)
            reviews_val = random.randint(10, 55)
            views_val = random.randint(300, 1800)
        else:
            tier = "elite"
            # Strictly below 2.9 (1.5 to 2.8)
            rating = round(random.uniform(1.5, 2.8), 1)
            reviews_val = random.randint(5, 30)
            views_val = random.randint(150, 900)

        return tier, rating, reviews_val, views_val

    def _assign_field(self, obj, field_map, candidates, value, fields_to_update, as_decimal=False):
        """Sets all matching candidate fields on the model instance safely."""
        assigned = False
        for fname in candidates:
            if fname in field_map:
                field_obj = field_map[fname]
                internal_type = field_obj.get_internal_type()
                if as_decimal or internal_type == "DecimalField":
                    setattr(obj, fname, Decimal(str(value)))
                elif internal_type in ("IntegerField", "PositiveIntegerField", "BigIntegerField", "SmallIntegerField"):
                    setattr(obj, fname, int(value))
                else:
                    setattr(obj, fname, float(value))
                fields_to_update.add(fname)
                assigned = True
        return assigned

    def _process_model(self, model, states, affordable_max, average_max, only_empty, dry_run):
        concrete_fields = {f.name: f for f in model._meta.concrete_fields}
        qs = model.objects.all()

        # Filter active records if an active flag exists
        for active_field in ("is_active", "isActive", "active"):
            if active_field in concrete_fields:
                qs = qs.filter(**{active_field: True})
                break

        # Filter by state (supports both CharField and ForeignKey to a State model)
        if states:
            state_field = concrete_fields.get("state")
            is_fk = bool(state_field and state_field.is_relation)
            state_q = Q()
            for st in states:
                cleaned = st.strip()
                if not cleaned:
                    continue
                if is_fk:
                    state_q |= Q(state__name__iexact=cleaned)
                else:
                    state_q |= Q(state__iexact=cleaned)
            qs = qs.filter(state_q)

        # Prefetch courses if available to avoid N+1 queries
        for rel_name in ("courses", "course_set"):
            if hasattr(model, rel_name):
                try:
                    qs = qs.prefetch_related(rel_name)
                except Exception:
                    pass

        records = list(qs)
        if not records:
            self.stdout.write(
                self.style.WARNING(f"[{model._meta.label}] No matching records found.")
            )
            return

        fields_to_update = set()
        updated_records = []
        tier_counts = {"affordable": 0, "average": 0, "elite": 0}
        skipped = 0

        for obj in records:
            if only_empty:
                cur_rev = int(
                    getattr(obj, "reviews_count", None)
                    or getattr(obj, "reviewsCount", None)
                    or getattr(obj, "reviews", None)
                    or 0
                )
                cur_views = int(
                    getattr(obj, "views_count", None)
                    or getattr(obj, "viewsCount", None)
                    or getattr(obj, "views", None)
                    or 0
                ) + int(getattr(obj, "manual_views_boost", 0) or 0)
                if cur_rev > 0 or cur_views > 0:
                    skipped += 1
                    continue

            fee = self._get_effective_fee(obj)
            tier, rating_val, reviews_val, views_val = self._generate_tier_values(
                fee, affordable_max, average_max
            )
            tier_counts[tier] += 1

            # 1) Rating fields
            self._assign_field(
                obj,
                concrete_fields,
                ("manual_rating", "rating", "avg_rating"),
                rating_val,
                fields_to_update,
            )

            # 2) Reviews count fields (supports reviews_count, reviewsCount, review_count, reviews)
            assigned_reviews = self._assign_field(
                obj,
                concrete_fields,
                ("manual_reviews_boost", "reviews_count", "reviewsCount", "review_count", "reviews"),
                reviews_val,
                fields_to_update,
            )

            # 3) Views fields (prefer manual_views_boost if present, else views_count/view_count/views)
            if "manual_views_boost" in concrete_fields:
                self._assign_field(
                    obj,
                    concrete_fields,
                    ("manual_views_boost",),
                    views_val,
                    fields_to_update,
                )
            else:
                self._assign_field(
                    obj,
                    concrete_fields,
                    ("views_count", "viewsCount", "view_count", "views"),
                    views_val,
                    fields_to_update,
                )

            if assigned_reviews or "manual_views_boost" in concrete_fields or any(
                f in concrete_fields for f in ("views_count", "viewsCount", "view_count", "views")
            ):
                updated_records.append(obj)

        self.stdout.write(f"\n=== Model: {model._meta.label} ===")
        self.stdout.write(
            f"Matched: {len(updated_records)} | Affordable: {tier_counts['affordable']}, "
            f"Average: {tier_counts['average']}, Elite: {tier_counts['elite']}, Skipped: {skipped}"
        )
        self.stdout.write(f"Updating DB fields: {sorted(fields_to_update)}")

        self.stdout.write("Sample preview (first 5):")
        for s in updated_records[:5]:
            s_fee = self._get_effective_fee(s)
            s_rating = getattr(s, "rating", getattr(s, "manual_rating", "-"))
            s_rev = (
                getattr(s, "reviews_count", None)
                if hasattr(s, "reviews_count")
                else getattr(s, "reviewsCount", getattr(s, "reviews", "-"))
            )
            s_views = (
                getattr(s, "manual_views_boost", None)
                if hasattr(s, "manual_views_boost")
                else getattr(s, "views_count", getattr(s, "viewsCount", getattr(s, "views", "-")))
            )
            self.stdout.write(
                f"  - {s.name} ({s.state}) | Fee: ₹{s_fee:,} | "
                f"Rating: {s_rating} | Reviews: {s_rev} | Views: {s_views}"
            )

        if dry_run:
            self.stdout.write(self.style.WARNING("[DRY RUN] No changes saved."))
            return

        if not updated_records or not fields_to_update:
            self.stdout.write(self.style.WARNING("Nothing to update."))
            return

        try:
            with transaction.atomic():
                model.objects.bulk_update(
                    updated_records,
                    list(fields_to_update),
                    batch_size=500,
                )
            self.stdout.write(
                self.style.SUCCESS(
                    f"Updated {len(updated_records)} records in {model._meta.label}!"
                )
            )
        except Exception as exc:
            raise CommandError(f"Bulk update failed for {model._meta.label}: {exc}")

    def handle(self, *args, **options):
        states = options.get("state")
        apply_all = options.get("all")
        only_model = options.get("model")
        affordable_max = options["affordable_max"]
        average_max = options["average_max"]
        only_empty = options["only_empty"]
        dry_run = options["dry_run"]

        if not states and not apply_all:
            raise CommandError(
                'Please specify --state "<State Name>" or pass --all to update every state.'
            )
        if affordable_max >= average_max:
            raise CommandError("--affordable-max must be smaller than --average-max.")

        models = self._discover_models(only_model)
        if not models:
            raise CommandError(
                "Could not find Institution/College models automatically. "
                'Pass --model "<ExactModelName>" (check your models.py).'
            )

        scope_label = "ALL STATES" if apply_all else ", ".join(states)
        self.stdout.write(f"\nProEduServ Seeder | Scope: {scope_label}")
        self.stdout.write(
            f"Fee Tiers -> Affordable: <= ₹{affordable_max:,} (4.0–5.0) | "
            f"Average: ₹{affordable_max + 1:,}–₹{average_max:,} (2.0–3.9) | "
            f"Elite: > ₹{average_max:,} (1.5–2.8)"
        )

        for model in models:
            self._process_model(
                model=model,
                states=states,
                affordable_max=affordable_max,
                average_max=average_max,
                only_empty=only_empty,
                dry_run=dry_run,
            )
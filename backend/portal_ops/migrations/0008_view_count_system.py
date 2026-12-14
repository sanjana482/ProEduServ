from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("portal_ops", "0007_contentitem_extra_views_contentitem_view_count"),
    ]

    operations = [
        migrations.CreateModel(
            name="ViewCountSettings",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("ip_daily_limit", models.PositiveIntegerField(default=20)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("updated_by", models.CharField(blank=True, default="", max_length=150)),
            ],
            options={
                "db_table": "portal_ops_view_count_settings",
            },
        ),
        migrations.CreateModel(
            name="ViewVisitorLog",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("content_type", models.CharField(db_index=True, max_length=32)),
                ("object_id", models.PositiveBigIntegerField(db_index=True)),
                ("view_date", models.DateField(db_index=True)),
                ("vid_hash", models.CharField(max_length=64)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "db_table": "portal_ops_view_visitor_log",
            },
        ),
        migrations.CreateModel(
            name="ViewIpDailyCount",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("content_type", models.CharField(db_index=True, max_length=32)),
                ("object_id", models.PositiveBigIntegerField(db_index=True)),
                ("view_date", models.DateField(db_index=True)),
                ("ip_hash", models.CharField(max_length=64)),
                ("count", models.PositiveIntegerField(default=0)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "db_table": "portal_ops_view_ip_daily_count",
            },
        ),
        migrations.AddConstraint(
            model_name="viewvisitorlog",
            constraint=models.UniqueConstraint(
                fields=("content_type", "object_id", "view_date", "vid_hash"),
                name="pe_uniq_view_visitor_day",
            ),
        ),
        migrations.AddConstraint(
            model_name="viewipdailycount",
            constraint=models.UniqueConstraint(
                fields=("content_type", "object_id", "view_date", "ip_hash"),
                name="pe_uniq_view_ip_day",
            ),
        ),
        migrations.AddIndex(
            model_name="viewvisitorlog",
            index=models.Index(fields=["content_type", "object_id", "view_date"], name="pe_vvl_target_day_idx"),
        ),
        migrations.AddIndex(
            model_name="viewipdailycount",
            index=models.Index(fields=["content_type", "object_id", "view_date"], name="pe_vidc_target_day_idx"),
        ),
    ]

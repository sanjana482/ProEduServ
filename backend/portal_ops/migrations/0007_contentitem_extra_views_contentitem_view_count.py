from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("portal_ops", "0006_emailtemplate_event_emailtemplate_receiver_type"),
    ]

    operations = [
        migrations.AddField(
            model_name="contentitem",
            name="extra_views",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name="contentitem",
            name="view_count",
            field=models.PositiveIntegerField(default=0),
        ),
    ]

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0006_boardingschool_extra_reviews_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='boardingschool',
            name='extra_views',
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name='college',
            name='extra_views',
            field=models.PositiveIntegerField(default=0),
        ),
    ]

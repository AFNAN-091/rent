from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Route",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("code", models.CharField(max_length=50, unique=True)),
                ("name_bn", models.CharField(max_length=255)),
                ("name_en", models.CharField(blank=True, max_length=255)),
                ("fare_rate_per_km", models.DecimalField(decimal_places=2, max_digits=6)),
                ("minimum_fare", models.DecimalField(decimal_places=2, max_digits=6)),
                ("total_distance_km", models.DecimalField(decimal_places=2, max_digits=6)),
                ("source_pdf", models.CharField(blank=True, max_length=255)),
                ("source_page_image", models.CharField(blank=True, max_length=255)),
            ],
            options={"ordering": ("code",)},
        ),
        migrations.CreateModel(
            name="Stop",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("order", models.PositiveIntegerField()),
                ("name_bn", models.CharField(max_length=255)),
                ("name_en", models.CharField(blank=True, max_length=255)),
                ("distance_km", models.DecimalField(decimal_places=2, max_digits=6)),
                (
                    "route",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="stops", to="routes.route"),
                ),
            ],
            options={
                "ordering": ("route", "order"),
                "unique_together": {("route", "order")},
            },
        ),
        migrations.CreateModel(
            name="Fare",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("fare", models.DecimalField(decimal_places=2, max_digits=6)),
                (
                    "from_stop",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="fares_from", to="routes.stop"),
                ),
                (
                    "route",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="fares", to="routes.route"),
                ),
                (
                    "to_stop",
                    models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="fares_to", to="routes.stop"),
                ),
            ],
            options={
                "ordering": ("route", "from_stop__order", "to_stop__order"),
                "unique_together": {("route", "from_stop", "to_stop")},
            },
        ),
    ]

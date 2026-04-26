from django.db import models


class Route(models.Model):
    code = models.CharField(max_length=50, unique=True)
    name_bn = models.CharField(max_length=255)
    name_en = models.CharField(max_length=255, blank=True)
    fare_rate_per_km = models.DecimalField(max_digits=6, decimal_places=2)
    minimum_fare = models.DecimalField(max_digits=6, decimal_places=2)
    total_distance_km = models.DecimalField(max_digits=6, decimal_places=2)
    source_pdf = models.CharField(max_length=255, blank=True)
    source_page_image = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ("code",)

    def __str__(self):
        return f"{self.code} - {self.name_bn}"


class Stop(models.Model):
    route = models.ForeignKey(Route, on_delete=models.CASCADE, related_name="stops")
    order = models.PositiveIntegerField()
    name_bn = models.CharField(max_length=255)
    name_en = models.CharField(max_length=255, blank=True)
    distance_km = models.DecimalField(max_digits=6, decimal_places=2)

    class Meta:
        ordering = ("route", "order")
        unique_together = ("route", "order")

    def __str__(self):
        return f"{self.route.code} - {self.name_bn}"


class Fare(models.Model):
    route = models.ForeignKey(Route, on_delete=models.CASCADE, related_name="fares")
    from_stop = models.ForeignKey(Stop, on_delete=models.CASCADE, related_name="fares_from")
    to_stop = models.ForeignKey(Stop, on_delete=models.CASCADE, related_name="fares_to")
    fare = models.DecimalField(max_digits=6, decimal_places=2)

    class Meta:
        ordering = ("route", "from_stop__order", "to_stop__order")
        unique_together = ("route", "from_stop", "to_stop")

    def __str__(self):
        return f"{self.route.code}: {self.from_stop.name_bn} -> {self.to_stop.name_bn}"

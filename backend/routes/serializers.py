from rest_framework import serializers

from .models import Fare, Route, Stop


class StopSerializer(serializers.ModelSerializer):
    class Meta:
        model = Stop
        fields = ("id", "order", "name_bn", "name_en", "distance_km")


class RouteListSerializer(serializers.ModelSerializer):
    stop_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Route
        fields = (
            "id",
            "code",
            "name_bn",
            "name_en",
            "fare_rate_per_km",
            "minimum_fare",
            "total_distance_km",
            "stop_count",
        )


class RouteDetailSerializer(serializers.ModelSerializer):
    stops = StopSerializer(many=True, read_only=True)

    class Meta:
        model = Route
        fields = (
            "id",
            "code",
            "name_bn",
            "name_en",
            "fare_rate_per_km",
            "minimum_fare",
            "total_distance_km",
            "source_pdf",
            "source_page_image",
            "stops",
        )


class FareSerializer(serializers.ModelSerializer):
    route_code = serializers.CharField(source="route.code", read_only=True)
    from_stop_name = serializers.CharField(source="from_stop.name_bn", read_only=True)
    to_stop_name = serializers.CharField(source="to_stop.name_bn", read_only=True)

    class Meta:
        model = Fare
        fields = ("route_code", "from_stop_name", "to_stop_name", "fare")

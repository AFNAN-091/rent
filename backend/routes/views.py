from django.db.models import Count
from rest_framework import generics
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Fare, Route, Stop
from .serializers import FareSerializer, RouteDetailSerializer, RouteListSerializer


class RouteListView(generics.ListAPIView):
    serializer_class = RouteListSerializer

    def get_queryset(self):
        return Route.objects.annotate(stop_count=Count("stops")).order_by("code")


class RouteDetailView(generics.RetrieveAPIView):
    queryset = Route.objects.prefetch_related("stops")
    serializer_class = RouteDetailSerializer


class FareLookupView(APIView):
    def get(self, request):
        route_id = request.query_params.get("route_id")
        from_stop_id = request.query_params.get("from_stop")
        to_stop_id = request.query_params.get("to_stop")

        if not route_id or not from_stop_id or not to_stop_id:
            raise ValidationError("route_id, from_stop and to_stop are required.")

        try:
            route = Route.objects.get(pk=route_id)
        except Route.DoesNotExist as exc:
            raise NotFound("Route not found.") from exc

        try:
            from_stop = Stop.objects.get(pk=from_stop_id, route=route)
            to_stop = Stop.objects.get(pk=to_stop_id, route=route)
        except Stop.DoesNotExist as exc:
            raise NotFound("One or both stops were not found for this route.") from exc

        fare = (
            Fare.objects.filter(route=route, from_stop=from_stop, to_stop=to_stop).first()
            or Fare.objects.filter(route=route, from_stop=to_stop, to_stop=from_stop).first()
        )

        if fare is None:
            raise NotFound("Fare not found for the selected stop pair.")

        return Response(FareSerializer(fare).data)

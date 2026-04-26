import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from routes.models import Fare, Route, Stop


class Command(BaseCommand):
    help = "Seed route and fare data from route JSON files or data/dhaka_bus_fare_charts.json"

    def add_arguments(self, parser):
        parser.add_argument(
            "--source",
            choices=["master", "routes", "all"],
            default=None,
            help="Choose data source: master file, per-route files, or both.",
        )

    def handle(self, *args, **options):
        backend_dir = Path(__file__).resolve().parents[3]
        project_root = backend_dir.parent
        data_dir = project_root / "data" / "routes"
        master_file = project_root / "data" / "dhaka_bus_fare_charts.json"
        source = options["source"]

        if source is None:
            source = "master" if master_file.exists() else "routes"

        imported_routes = 0

        if source in {"master", "all"}:
            if not master_file.exists():
                self.stderr.write(self.style.ERROR(f"Master data file not found: {master_file}"))
                return
            imported_routes += self._import_master_file(master_file)

        if source in {"routes", "all"}:
            if not data_dir.exists():
                self.stderr.write(self.style.ERROR(f"Data directory not found: {data_dir}"))
                return

            files = sorted(data_dir.glob("*.json"))
            if not files:
                self.stderr.write(self.style.ERROR("No route JSON files found."))
                return

            for file_path in files:
                self._import_route_file(file_path)
            imported_routes += len(files)

        self.stdout.write(self.style.SUCCESS(f"Imported {imported_routes} route dataset(s)."))

    @transaction.atomic
    def _import_route_file(self, file_path: Path):
        payload = json.loads(file_path.read_text(encoding="utf-8"))

        route, _ = Route.objects.update_or_create(
            code=payload["route_code"],
            defaults={
                "name_bn": payload["route_name_bn"],
                "name_en": payload.get("route_name_en", ""),
                "fare_rate_per_km": payload["fare_rate_per_km"],
                "minimum_fare": payload["minimum_fare"],
                "total_distance_km": payload["total_distance_km"],
                "source_pdf": payload.get("source_pdf", ""),
                "source_page_image": payload.get("source_page_image", ""),
            },
        )

        route.stops.all().delete()
        route.fares.all().delete()

        stop_map = {}
        for stop_data in payload["stops"]:
            stop = Stop.objects.create(
                route=route,
                order=stop_data["order"],
                name_bn=stop_data["name_bn"],
                name_en=stop_data.get("name_en", ""),
                distance_km=stop_data["distance_km"],
            )
            stop_map[stop.order] = stop

        Fare.objects.bulk_create(
            [
                Fare(
                    route=route,
                    from_stop=stop_map[item["from_order"]],
                    to_stop=stop_map[item["to_order"]],
                    fare=item["fare"],
                )
                for item in payload["fares"]
            ]
        )

    @transaction.atomic
    def _import_master_file(self, file_path: Path):
        payload = json.loads(file_path.read_text(encoding="utf-8"))
        default_rate = payload["fare_rate_per_km_per_passenger"]
        default_minimum = payload["minimum_fare"]
        routes = payload.get("routes", [])

        for route_payload in routes:
            route, _ = Route.objects.update_or_create(
                code=route_payload["route_number"],
                defaults={
                    "name_bn": route_payload["route_name"],
                    "name_en": "",
                    "fare_rate_per_km": route_payload.get(
                        "fare_rate_per_km_per_passenger", default_rate
                    ),
                    "minimum_fare": route_payload.get("minimum_fare", default_minimum),
                    "total_distance_km": route_payload["total_distance_km"],
                    "source_pdf": file_path.name,
                    "source_page_image": "",
                },
            )

            route.stops.all().delete()
            route.fares.all().delete()

            stop_map = {}
            for index, stop_data in enumerate(route_payload.get("stops", []), start=1):
                stop = Stop.objects.create(
                    route=route,
                    order=index,
                    name_bn=stop_data["name"],
                    name_en="",
                    distance_km=stop_data["distance_km"],
                )
                stop_map[stop.name_bn] = stop

            fare_rows = []
            for fare_data in route_payload.get("fares", []):
                from_stop = stop_map.get(fare_data["from"])
                to_stop = stop_map.get(fare_data["to"])
                if not from_stop or not to_stop:
                    continue
                fare_rows.append(
                    Fare(
                        route=route,
                        from_stop=from_stop,
                        to_stop=to_stop,
                        fare=fare_data["fare"],
                    )
                )

            Fare.objects.bulk_create(fare_rows)

        return len(routes)

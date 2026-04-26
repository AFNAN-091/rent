# Rent Data Plan

## What is in this workspace

- `fb94d969-9720-4dc6-9589-64d61937f43e.pdf`
- `pages/`
  Extracted page images from the PDF.
- `data/routes/pallabi-sadarghat-a102.json`
  One manually verified route dataset from page 1.
- `scripts/extract-pdf-images.js`
  Reusable extractor for embedded page images from the PDF.

## Recommended Django model

Use three tables:

1. `Route`
2. `Stop`
3. `Fare`

Suggested shape:

```python
class Route(models.Model):
    code = models.CharField(max_length=50, unique=True)
    name_bn = models.CharField(max_length=255)
    name_en = models.CharField(max_length=255, blank=True)
    fare_rate_per_km = models.DecimalField(max_digits=6, decimal_places=2)
    minimum_fare = models.DecimalField(max_digits=6, decimal_places=2)
    total_distance_km = models.DecimalField(max_digits=6, decimal_places=2)


class Stop(models.Model):
    route = models.ForeignKey(Route, on_delete=models.CASCADE, related_name="stops")
    order = models.PositiveIntegerField()
    name_bn = models.CharField(max_length=255)
    name_en = models.CharField(max_length=255, blank=True)
    distance_km = models.DecimalField(max_digits=6, decimal_places=2)


class Fare(models.Model):
    route = models.ForeignKey(Route, on_delete=models.CASCADE, related_name="fares")
    from_stop = models.ForeignKey(Stop, on_delete=models.CASCADE, related_name="fares_from")
    to_stop = models.ForeignKey(Stop, on_delete=models.CASCADE, related_name="fares_to")
    fare = models.DecimalField(max_digits=6, decimal_places=2)
```

## API shape

For route lookup:

`GET /api/routes/`

For one route with stops:

`GET /api/routes/:id/`

For fare lookup:

`GET /api/fares/?route_id=1&from_stop=7&to_stop=10`

Response example:

```json
{
  "route_code": "A-102",
  "from_stop": "ফার্মগেট",
  "to_stop": "রায়সাহেব বাজার",
  "fare": 17.0
}
```

## React UI shape

Use:

- route dropdown
- source stop dropdown
- destination stop dropdown
- fare result card

Flow:

1. Load routes
2. Load stops for selected route
3. Filter destination stops to stops after the selected source
4. Fetch fare for the selected pair

## Important limitation

The PDF is scanned and image-based. OCR works for headers, but the table grid still needs manual verification page by page if you want production-grade data for all 28 pages.

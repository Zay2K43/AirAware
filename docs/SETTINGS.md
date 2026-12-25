# Settings

Values marked "test" are placeholders. A person has to replace each one before families use the app.

## config/settings.json

| Setting | What it does | Who may change it | Replaced by |
| --- | --- | --- | --- |
| allowedHours | The app only talks about activity between 6 am and 8 pm Houston time. | Product owner | Not a test value |
| features.pollen | Off. Switching it on is step 13.3, only with the City's written permission. | The user, with that permission | Step 13.3 |
| privacy.status | The privacy page shows "Draft" until it is "approved". A draft blocks the family version. | Lawyer or privacy reviewer | Step 10.2 |
| ageLimits.airnowForecastMaxIssueDaysAgo | An AirNow forecast issued before yesterday is not used. | Clinicians | Step 10.2 |
| ageLimits.airnowReadingMaxHours | An air reading older than this many hours is not used. | Clinicians | Step 10.2 |
| ageLimits.noaaRunMaxHours | An hourly forecast run older than this is not used to suggest a time. | Product owner and clinicians | Step 10.2 |
| ageLimits.weatherServiceMaxHours | A heat forecast older than this is not used. | Clinicians | Step 10.2 |
| timing.mode | Whether a better time is given as exact hours, a part of the day, or "morning". | Product owner and clinicians | Step 8.4 |
| timing.parts | The hours that count as morning, midday and afternoon. | Product owner. The panel wording in messages/ names these hours, so change both. | Step 8.4 |
| timing.minDifference | A smaller difference than this is not worth mentioning. | Product owner and clinicians | Step 8.4 |
| activities | How long each activity lasts and how hard it is. | Product owner and clinicians | Step 10.2 |

## config/areas.json

| Setting | What it does | Who may change it | Replaced by |
| --- | --- | --- | --- |
| Each area's point | Where heat and hourly forecasts are read for that area. | Product owner | Step 8.4 |
| Each area's names | What parents see in English and Spanish. | Product owner and Spanish reviewer | Step 9.4 |

## Rule tables in rules/

Clinicians own them. The heat cutoffs 77.7, 88.8 and 99.9 are fake on purpose.

## Assumptions for clinicians to confirm

- When only one time option is left, the app says it cannot compare times, not that conditions are similar.
- "Go in the morning" is shown when ozone is the main pollutant and the category is Unhealthy for Sensitive Groups or worse.

## Heat measure (`heat.measure`)

WBGT (`wbgtF`), because on 2026-12-23 the National Weather Service had real values for all six areas. To be confirmed against the two-week recorder report.

**Question for clinicians:** if the measure is ever changed to heat index, the Weather Service leaves it empty on cool hours. The collector then uses the air temperature for those hours. Is that acceptable?

"""Run with: python -m unittest discover -s research/forecast-test"""
import unittest
from datetime import date, datetime, timezone
from pathlib import Path

import noaa_archive as noaa

SAVED = Path(__file__).parent / "fixtures" / "20260713-12z-hour3.grib2"


def utc(*parts):
    return datetime(*parts, tzinfo=timezone.utc)


class SavedMessage(unittest.TestCase):
    def test_reads_time_and_values_from_a_saved_block(self):
        run, start, values = noaa.read_message(SAVED.read_bytes(), {"central": (29.76, -95.37)})
        # Third block of the 12 UTC run: the hour from 14:00 to 15:00 UTC.
        self.assertEqual((run, start), (utc(2026, 7, 13, 12), utc(2026, 7, 13, 14)))
        self.assertAlmostEqual(values["central"], 18.1, places=1)


class Times(unittest.TestCase):
    def test_a_parent_at_645_has_the_previous_days_12_utc_run(self):
        self.assertEqual(noaa.run_for(date(2026, 7, 14)), utc(2026, 7, 13, 12))

    def test_wanted_hours_are_6_am_to_8_pm_in_houston(self):
        summer = noaa.wanted_hours(date(2026, 7, 14))
        self.assertEqual((summer[0], summer[-1], len(summer)), (utc(2026, 7, 14, 11), utc(2026, 7, 15, 0), 14))
        # Standard time in November is one hour further from UTC.
        self.assertEqual(noaa.wanted_hours(date(2026, 11, 14))[0], utc(2026, 11, 14, 12))


class Files(unittest.TestCase):
    def test_finds_the_file_under_either_name(self):
        for name in ["aqm.t12z.ave_1hr_o3_bc.20260713.227.grib2", "aqm.t12z.ave_1hr_o3_bc.227.grib2"]:
            listing = f"<Key>AQMv7/CS/x/12/aqm.t12z.ave_1hr_o3.227.grib2</Key><Key>AQMv7/CS/x/12/{name}</Key>"
            self.assertEqual(noaa.pick_key(listing), f"AQMv7/CS/x/12/{name}")
        self.assertIsNone(noaa.pick_key("<Key>AQMv7/CS/x/12/aqm.t12z.max_1hr_o3_bc.227.grib2</Key>"))


if __name__ == "__main__":
    unittest.main()

# Open Dates

Employment-based priority dates for Other Countries and Regions: every chargeability area except mainland China, India, Mexico, and the Philippines.

Check a date takes any category, priority date, and country, then shows the matching bulletin column and status. Refresh re-reads the USCIS filing chart. Case status reads a JSON file pasted from a signed-in USCIS account and keeps it in the browser. The category pages count pending I-485s from the USCIS inventory for Rest of the World, China, India, Mexico, or the Philippines (September 3, October 5, and November 9, 2026).

Published at [https://skylar-yigezeng.github.io/row-queue/](https://skylar-yigezeng.github.io/row-queue/).

```bash
python3 scripts/build_inventory.py
python3 -m http.server 8765
```

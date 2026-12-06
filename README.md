# ROW queue

A Rest of World companion to the China-mainland I-485 tools at [boston-apiao.github.io](https://boston-apiao.github.io).

Rest of the World, in the USCIS employment-based inventory, is every chargeability area except mainland China, India, Mexico, and the Philippines. That is the Visa Bulletin column “All Chargeability Areas Except Those Listed.”

The category pages estimate how many pending I-485s have an earlier priority date. They use the USCIS workbooks in `data/uscis/` (September 3, October 5, and November 9, 2026) and the December 2026 Visa Bulletin.

EB-2 Table B for Rest of World, Mexico, and the Philippines is still March 15, 2026. The final action date is April 1, 2025. EB-1 Table A and Table B are both Current for those three chargeability areas.

PERM timing, employer PERM records, and the NIW approval percentiles on the China site are not chargeability tables, so they are not rebuilt here.

Published at [https://skylar-yigezeng.github.io/row-queue/](https://skylar-yigezeng.github.io/row-queue/).

```bash
python3 scripts/build_inventory.py
python3 -m http.server 8765
```

# orders.csv: data notes

Exported nightly from the shop database by the finance team.

- order_id: unique per order. The export job retries on timeouts, so the same order can appear more than once with identical values; count each order_id once.
- order_date: the date the order was placed (YYYY-MM-DD).
- customer_id: stable customer identifier.
- region: the sales region. Values are typed by hand in the back office, so case and spacing vary ("north", "North ", "NORTH" are the same region).
- amount: the order total in pence, as an integer.
- status: paid, refunded or test. Refunded orders earn no revenue. Test orders are placed by staff to check the checkout and are not real sales; leave them out of every figure.

The export covers a few days either side of the quarter so late-arriving rows are not lost; filter by order_date.

from invoice import calculate_invoice_total, is_empty

ORDERS = [
    ([{"price": 10.0, "qty": 2}, {"price": 3.5, "qty": 4}], "EU"),
    ([{"price": 99.99, "qty": 1}], "US"),
    ([], "XX"),
]


def report():
    lines = []
    for items, region in ORDERS:
        if is_empty(items):
            lines.append("empty")
            continue
        lines.append(str(calculate_invoice_total(items, region)))
        lines.append(str(calculate_invoice_total(items, region, discount=5)))
        lines.append(str(calculate_invoice_total(items, region, rounding=False)))
    return lines

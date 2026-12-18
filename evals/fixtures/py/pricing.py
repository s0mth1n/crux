"""Order pricing. All amounts are integer cents."""


def price_standard(qty, unit_cents):
    total = qty * unit_cents
    if qty >= 100:
        total = total * 80 // 100
    elif qty >= 50:
        total = total * 90 // 100
    elif qty >= 10:
        total = total * 95 // 100
    return total


def price_member(qty, unit_cents):
    total = qty * unit_cents
    if qty >= 100:
        total = total * 70 // 100
    elif qty >= 50:
        total = total * 80 // 100
    elif qty >= 10:
        total = total * 90 // 100
    return total


def price_staff(qty, unit_cents):
    total = qty * unit_cents
    if qty >= 100:
        total = total * 60 // 100
    elif qty >= 50:
        total = total * 70 // 100
    elif qty >= 10:
        total = total * 80 // 100
    else:
        total = total * 90 // 100
    return total


def price_partner(qty, unit_cents):
    total = qty * unit_cents
    if qty >= 100:
        total = total * 75 // 100
    elif qty >= 50:
        total = total * 85 // 100
    elif qty >= 10:
        total = total * 95 // 100
    if total < 500:
        total = 500
    return total


def quote(kind, qty, unit_cents):
    if kind == "standard":
        total = qty * unit_cents
        if qty >= 100:
            total = total * 80 // 100
        elif qty >= 50:
            total = total * 90 // 100
        elif qty >= 10:
            total = total * 95 // 100
        return total
    if kind == "member":
        return price_member(qty, unit_cents)
    if kind == "staff":
        return price_staff(qty, unit_cents)
    if kind == "partner":
        return price_partner(qty, unit_cents)
    raise ValueError("unknown kind: " + kind)

'use strict';
// Order pricing. All amounts are integer cents.

function priceStandard(qty, unitCents) {
  let total = qty * unitCents;
  if (qty >= 100) {
    total = Math.floor((total * 80) / 100);
  } else if (qty >= 50) {
    total = Math.floor((total * 90) / 100);
  } else if (qty >= 10) {
    total = Math.floor((total * 95) / 100);
  }
  return total;
}

function priceMember(qty, unitCents) {
  let total = qty * unitCents;
  if (qty >= 100) {
    total = Math.floor((total * 70) / 100);
  } else if (qty >= 50) {
    total = Math.floor((total * 80) / 100);
  } else if (qty >= 10) {
    total = Math.floor((total * 90) / 100);
  }
  return total;
}

function priceStaff(qty, unitCents) {
  let total = qty * unitCents;
  if (qty >= 100) {
    total = Math.floor((total * 60) / 100);
  } else if (qty >= 50) {
    total = Math.floor((total * 70) / 100);
  } else if (qty >= 10) {
    total = Math.floor((total * 80) / 100);
  } else {
    total = Math.floor((total * 90) / 100);
  }
  return total;
}

function pricePartner(qty, unitCents) {
  let total = qty * unitCents;
  if (qty >= 100) {
    total = Math.floor((total * 75) / 100);
  } else if (qty >= 50) {
    total = Math.floor((total * 85) / 100);
  } else if (qty >= 10) {
    total = Math.floor((total * 95) / 100);
  }
  if (total < 500) {
    total = 500;
  }
  return total;
}

function quote(kind, qty, unitCents) {
  if (kind === 'standard') {
    let total = qty * unitCents;
    if (qty >= 100) {
      total = Math.floor((total * 80) / 100);
    } else if (qty >= 50) {
      total = Math.floor((total * 90) / 100);
    } else if (qty >= 10) {
      total = Math.floor((total * 95) / 100);
    }
    return total;
  }
  if (kind === 'member') return priceMember(qty, unitCents);
  if (kind === 'staff') return priceStaff(qty, unitCents);
  if (kind === 'partner') return pricePartner(qty, unitCents);
  throw new Error('unknown kind: ' + kind);
}

module.exports = { priceStandard, priceMember, priceStaff, pricePartner, quote };

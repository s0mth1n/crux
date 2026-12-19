# Incident review: card checkout outage, 3 December 2026

Prepared by the platform team for the weekly operations review. This document is long on purpose; it is the full record.

## Background

Larkfield's checkout sends card payments through a small proxy that sits in front of our payment gateway. The proxy terminates TLS with a certificate that a scheduled renewal job replaces every 60 days. PayPal payments do not go through this proxy. The proxy has run without a change since March, and most of the team had not looked at it this year.

## Timeline (all times UTC)

- 14:12 Card payments start failing with a handshake error at the gateway. PayPal checkouts keep working.
- 14:18 The first customer posts on social media that card checkout is broken. Support sees three tickets in five minutes.
- 14:24 Support escalates to the on-call engineer, Tomás Reyes.
- 14:31 The first automated alert fires. The error-rate alert only fires after 10 minutes of sustained errors above 5 per cent, and the first minutes of the outage were below that line because traffic was low after lunch.
- 14:33 Tomás suspects a database failover, because one happened on the same cluster the week before. He spends twelve minutes checking replication. The database is healthy and this turns out to be a dead end.
- 14:45 Priya Nair joins and reads the proxy logs, which show the certificate expired at 14:12.
- 14:51 The renewal job's logs show it has failed every night since 12 November. A cleanup of unused service accounts on 11 November deleted the account the job ran as. The job logged an error each night, but nothing watches those logs.
- 14:57 Priya installs a renewed certificate by hand.
- 14:59 Card payments recover. Error rates return to normal by 15:01.

## Impact

The outage lasted 47 minutes, from 14:12 to 14:59. About 2,300 card checkouts failed. PayPal checkouts were not affected. Finance has a first estimate of the revenue at risk but has asked us not to quote it until customers who retried are matched up, which will take until the end of the month. No payment data was exposed: the failure was a refused connection, not a leak.

## Cause

The certificate on the payment proxy expired because the job that renews it had been failing silently for three weeks. It failed because its service account was deleted in the 11 November cleanup. There was no alert on certificate expiry and no alert on the renewal job failing.

The database failover suspicion cost twelve minutes but had nothing to do with the outage.

## What went well

Support escalated quickly. Priya found the cause within minutes of joining. The manual renewal worked first time.

## Follow-ups

1. Alert on certificate expiry for every certificate we serve, 21 days before it expires. Owner: Priya Nair. Due 15 December.
2. Restore a dedicated service account for the renewal job, and alert when the job fails. Owner: Tomás Reyes. Due 10 December.
3. Change the error-rate alert so it fires after 2 minutes instead of 10. Owner: Dana Okafor. Due 12 December.

## Appendix: discussion notes

The team discussed whether to move certificate handling to the cloud provider's managed certificates. This would remove the renewal job altogether but needs a change to how the proxy is deployed. No decision was taken; it will come back to the architecture forum in January. The team also discussed whether the service account cleanup should have been reviewed more carefully. The cleanup script listed accounts with no logins in 90 days, and the renewal job's account had not logged in interactively, which is why it was picked. The script will now skip accounts that own scheduled jobs, which Dana has already changed.

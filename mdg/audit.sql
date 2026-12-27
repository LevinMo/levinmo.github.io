-- SQLite, loaded by audit.py. One row per active supplier.
CREATE VIEW partners AS
 SELECT json_extract(value,'$.id') AS id,
        json_extract(value,'$.values[0]') AS company,
        json_extract(value,'$.values[5]') AS registry
 FROM export, json_each(export.doc,'$.active');

CREATE VIEW events AS
 SELECT CAST(key AS INTEGER) AS seq, json_extract(value,'$.id') AS request,
        json_extract(value,'$.action') AS action, json_extract(value,'$.role') AS actor
 FROM export, json_each(export.doc,'$.events');

CREATE VIEW exceptions AS
 SELECT registry AS reference, 'duplicate registry' AS finding
 FROM partners GROUP BY registry HAVING COUNT(*) > 1
 UNION ALL
 SELECT request, 'approval without preceding submission'
 FROM (SELECT *, LAG(action) OVER (PARTITION BY request ORDER BY seq) AS previous FROM events)
 WHERE action='approve' AND (previous IS NOT 'submit' OR actor IS NOT 'Freigabe');

-- Run after the migration and seed. Read-only practice in Workbench.
USE eptms_dev;
SHOW TABLES;
SHOW CREATE TABLE tasks;
-- Which user has a different role across organizations?
SELECT o.name, u.name, m.role
FROM memberships m JOIN organizations o ON o.id=m.org_id
JOIN users u ON u.id=m.user_id ORDER BY u.name,o.name;
-- Which task belongs to whom? Keep the unassigned task.
SELECT o.name AS organization,p.name AS project,t.title,
       COALESCE(u.name,'Unassigned') AS assignee,t.status
FROM tasks t JOIN projects p ON (p.org_id,p.id)=(t.org_id,t.project_id)
JOIN organizations o ON o.id=t.org_id
LEFT JOIN memberships m ON (m.org_id,m.user_id)=(t.org_id,t.assignee_id)
LEFT JOIN users u ON u.id=m.user_id
ORDER BY o.name,t.id;
-- Scope the query to Atlas. Compare this to tests/day2.js.
SET @org = (SELECT id FROM organizations WHERE slug='atlas');
SELECT id,title FROM tasks WHERE org_id=@org ORDER BY id;
SELECT p.name, COUNT(t.id) AS total, COUNT(t.assignee_id) AS assigned,
       COUNT(t.id)-COUNT(t.assignee_id) AS open_slots
FROM projects p LEFT JOIN tasks t ON t.project_id=p.id AND t.org_id=p.org_id
WHERE p.org_id=@org GROUP BY p.id,p.name;
EXPLAIN SELECT id,due_at FROM tasks WHERE org_id=@org AND project_id=1 ORDER BY due_at;

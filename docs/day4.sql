USE eptms_dev;
SELECT o.slug,u.name,m.role FROM organizations o
JOIN memberships m ON m.org_id=o.id JOIN users u ON u.id=m.user_id
ORDER BY o.id,u.id;
SELECT o.slug,i.email,i.role,i.expires_at,
CASE WHEN accepted_at IS NOT NULL THEN 'ACCEPTED'
     WHEN revoked_at IS NOT NULL THEN 'REVOKED'
     WHEN expires_at<=UTC_TIMESTAMP(3) THEN 'EXPIRED'
     ELSE 'PENDING' END AS state
FROM invitations i JOIN organizations o ON o.id=i.org_id ORDER BY i.created_at DESC;
-- Replace the sample slug below with the one from Postman.
SELECT o.slug,COUNT(m.user_id) AS member_count FROM organizations o
LEFT JOIN memberships m ON m.org_id=o.id WHERE o.slug='your-slug' GROUP BY o.id,o.slug;

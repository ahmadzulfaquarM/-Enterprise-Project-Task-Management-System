USE eptms_dev;
SELECT id,name,email,password_hash IS NOT NULL AS password_configured FROM users;
SELECT u.email,s.created_at,s.expires_at,s.revoked_at,
 CASE WHEN s.revoked_at IS NOT NULL THEN 'REVOKED'
 WHEN s.expires_at<=UTC_TIMESTAMP(3) THEN 'EXPIRED' ELSE 'ACTIVE' END AS state
FROM sessions s JOIN users u ON u.id=s.user_id ORDER BY s.created_at DESC;

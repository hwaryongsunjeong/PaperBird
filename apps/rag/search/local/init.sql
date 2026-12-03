CREATE DATABASE IF NOT EXISTS identity CHARACTER SET utf8mb4;
CREATE DATABASE IF NOT EXISTS document CHARACTER SET utf8mb4;
CREATE DATABASE IF NOT EXISTS rag CHARACTER SET utf8mb4;
CREATE DATABASE IF NOT EXISTS absa CHARACTER SET utf8mb4;
-- Synthetic local credentials. Never deploy these accounts to AWS.
CREATE USER IF NOT EXISTS 'identity_app'@'%' IDENTIFIED BY 'omoki-local-identity';
CREATE USER IF NOT EXISTS 'document_app'@'%' IDENTIFIED BY 'omoki-local-document';
CREATE USER IF NOT EXISTS 'rag_app'@'%' IDENTIFIED BY 'omoki-local-rag';
GRANT ALL ON identity.* TO 'identity_app'@'%';
GRANT ALL ON document.* TO 'document_app'@'%';
GRANT ALL ON rag.* TO 'rag_app'@'%';

SHOW DATABASES;
SHOW TABLES FROM factoryiq_lab;

USE factoryiq_lab;

CREATE TABLE IF NOT EXISTS app_users (
    id INT PRIMARY KEY,
    display_name VARCHAR(80) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    role_code VARCHAR(40) NOT NULL,
    account_id INT NULL,
    salt VARCHAR(64) NOT NULL,
    password_hash VARCHAR(128) NOT NULL,

    FOREIGN KEY (account_id)
    REFERENCES accounts(id)
);

SHOW TABLES;

USE factoryiq_lab;

CREATE TABLE IF NOT EXISTS entries (
    id INT PRIMARY KEY AUTO_INCREMENT,
    account_id INT NOT NULL,
    project_id INT NULL,
    internal_only BOOLEAN NOT NULL,
    kind VARCHAR(32) NOT NULL,
    title VARCHAR(150) NOT NULL,
    status VARCHAR(50) NOT NULL,
    owner_name VARCHAR(80) NOT NULL,
    due_date DATE NOT NULL,
    details_json TEXT NOT NULL,
    revision INT NOT NULL,
    changed_at BIGINT NOT NULL,

    FOREIGN KEY (account_id)
    REFERENCES accounts(id),

    FOREIGN KEY (project_id)
    REFERENCES entries(id)
);
SHOW TABLES;



USE factoryiq_lab;

CREATE TABLE IF NOT EXISTS attachments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    entry_id INT NOT NULL,
    filename VARCHAR(160) NOT NULL,
    contents MEDIUMBLOB NOT NULL,

    FOREIGN KEY (entry_id)
    REFERENCES entries(id)
);


SHOW TABLES;
DESC attachments;

USE factoryiq_lab;

CREATE TABLE IF NOT EXISTS activity (
    id INT PRIMARY KEY AUTO_INCREMENT,
    entry_id INT NOT NULL,
    author_id INT NOT NULL,
    event_type VARCHAR(24) NOT NULL,
    message TEXT NOT NULL,
    snapshot_json TEXT,
    attachment_id INT,
    created_at BIGINT NOT NULL,

    FOREIGN KEY (entry_id)
    REFERENCES entries(id),

    FOREIGN KEY (author_id)
    REFERENCES app_users(id),

    FOREIGN KEY (attachment_id)
    REFERENCES attachments(id)
);

USE factoryiq_lab;

SHOW TABLES;
DESC activity;
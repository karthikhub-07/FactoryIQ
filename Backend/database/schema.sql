CREATE DATABASE IF NOT EXISTS factoryiq_lab;
USE factoryiq_lab;

SELECT DATABASE();
CREATE TABLE IF NOT EXISTS accounts (
    id INT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);
SHOW TABLES;

DESC accounts;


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
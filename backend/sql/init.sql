CREATE TABLE IF NOT EXISTS users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nickname   VARCHAR(50)  NOT NULL,
  account    VARCHAR(50)  NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  role       ENUM('merchant', 'user') DEFAULT 'user',
  created_at DATETIME     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(200)    NOT NULL,
  image_url      VARCHAR(500)    DEFAULT '',
  description    TEXT,
  start_price    DECIMAL(10,2)   DEFAULT 0.00,
  increment      DECIMAL(10,2)   NOT NULL,
  ceiling_price  DECIMAL(10,2)   DEFAULT NULL,
  duration       INT             NOT NULL DEFAULT 300,
  status         ENUM('pending','ongoing','ended','cancelled')
                                 DEFAULT 'pending',
  current_price  DECIMAL(10,2)   DEFAULT 0.00,
  winner_id      INT             DEFAULT NULL,
  start_time     DATETIME        DEFAULT NULL,
  end_time       DATETIME        DEFAULT NULL,
  created_at     DATETIME        DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME        DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS bids (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT            NOT NULL,
  user_id    INT            NOT NULL,
  amount     DECIMAL(10,2)  NOT NULL,
  created_at DATETIME       DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_product (product_id),
  INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  product_id  INT            NOT NULL,
  user_id     INT            NOT NULL,
  final_price DECIMAL(10,2)  NOT NULL,
  status      ENUM('unpaid','paid') DEFAULT 'unpaid',
  created_at  DATETIME       DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO users (nickname, account, password, role) VALUES ('商家小明', 'merchant1', '123456', 'merchant');
INSERT INTO users (nickname, account, password, role) VALUES ('用户张三', 'zhangsan', '123456', 'user');
INSERT INTO users (nickname, account, password, role) VALUES ('用户李四', 'lisi', '123456', 'user');

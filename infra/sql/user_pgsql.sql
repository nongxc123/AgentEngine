CREATE TABLE "user" (
    id          BIGSERIAL      PRIMARY KEY,
    username    VARCHAR(64)    NOT NULL,
    created_at  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_del      SMALLINT       NOT NULL DEFAULT 0
);

-- 表注释
COMMENT ON TABLE "user" IS '用户表';

-- 字段注释
COMMENT ON COLUMN "user".id         IS '主键ID，自增';
COMMENT ON COLUMN "user".username   IS '用户名';
COMMENT ON COLUMN "user".created_at IS '创建时间';
COMMENT ON COLUMN "user".updated_at IS '更新时间';
COMMENT ON COLUMN "user".is_del     IS '是否删除：0-未删除，1-已删除';

-- 为用户名添加唯一索引
CREATE UNIQUE INDEX uk_user_username ON "user" (username) WHERE is_del = 0;

-- 绑定触发器
CREATE TRIGGER trg_user_updated_at
BEFORE UPDATE ON "user"
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
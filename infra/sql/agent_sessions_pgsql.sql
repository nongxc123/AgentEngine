CREATE TABLE "agent_sessions" (
    id          VARCHAR(48)   PRIMARY KEY,
    snapshot    JSONB,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_del      SMALLINT      NOT NULL DEFAULT 0
);

COMMENT ON TABLE  "agent_sessions"            IS '智能体会话表';
COMMENT ON COLUMN "agent_sessions".id         IS '主键';
COMMENT ON COLUMN "agent_sessions".snapshot   IS '会话快照数据';
COMMENT ON COLUMN "agent_sessions".created_at IS '创建时间';
COMMENT ON COLUMN "agent_sessions".updated_at IS '更新时间';
COMMENT ON COLUMN "agent_sessions".is_del     IS '是否删除：0-未删除，1-已删除';

-- 绑定触发器
CREATE TRIGGER trg_agent_sessions_updated_at
BEFORE UPDATE ON "agent_sessions"
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
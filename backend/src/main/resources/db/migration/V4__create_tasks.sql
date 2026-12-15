CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phase_id UUID NOT NULL REFERENCES phases(id) ON DELETE CASCADE,
    title VARCHAR(160) NOT NULL,
    description TEXT NULL,
    priority VARCHAR(10) NOT NULL,
    status VARCHAR(20) NOT NULL,
    due_date DATE NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_tasks_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    CONSTRAINT ck_tasks_status CHECK (status IN ('TODO', 'IN_PROGRESS', 'DONE'))
);

CREATE INDEX IF NOT EXISTS idx_tasks_phase_updated_at ON tasks (phase_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_phase_status ON tasks (phase_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_phase_priority ON tasks (phase_id, priority);
CREATE INDEX IF NOT EXISTS idx_tasks_phase_due_date ON tasks (phase_id, due_date);

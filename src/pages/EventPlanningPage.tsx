import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiJson, apiVoid } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { EventTaskRow, EventTaskStatus, ScheduleItemRow } from '@/types/event-planning';
import type { EventRow } from '@/types/event';

const TASK_COLUMNS: { status: EventTaskStatus; label: string }[] = [
  { status: 'TODO', label: UK.planning.colTodo },
  { status: 'IN_PROGRESS', label: UK.planning.colInProgress },
  { status: 'DONE', label: UK.planning.colDone },
];

export function EventPlanningPage() {
  const { eventId = '' } = useParams();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');

  const [schTitle, setSchTitle] = useState('');
  const [schStart, setSchStart] = useState('');
  const [schEnd, setSchEnd] = useState('');
  const [schLoc, setSchLoc] = useState('');

  const { data: ev } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => apiJson<EventRow>(`/events/${eventId}`),
    enabled: Boolean(eventId),
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['event-tasks', eventId],
    queryFn: () => apiJson<EventTaskRow[]>(`/events/${eventId}/tasks`),
    enabled: Boolean(eventId),
  });

  const { data: schedule = [], isLoading: schLoading } = useQuery({
    queryKey: ['event-schedule', eventId],
    queryFn: () => apiJson<ScheduleItemRow[]>(`/events/${eventId}/schedule`),
    enabled: Boolean(eventId),
  });

  const invalidateTasks = () =>
    void queryClient.invalidateQueries({ queryKey: ['event-tasks', eventId] });
  const invalidateSch = () =>
    void queryClient.invalidateQueries({ queryKey: ['event-schedule', eventId] });

  const createTask = useMutation({
    mutationFn: () =>
      apiJson<EventTaskRow>(`/events/${eventId}/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          title: newTaskTitle.trim(),
          dueAt: newTaskDue ? new Date(newTaskDue).toISOString() : undefined,
        }),
      }),
    onSuccess: () => {
      setError(null);
      setNewTaskTitle('');
      setNewTaskDue('');
      invalidateTasks();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.planning.taskAddFail);
    },
  });

  const patchTask = useMutation({
    mutationFn: (p: { taskId: string; body: Record<string, unknown> }) =>
      apiJson<EventTaskRow>(`/events/${eventId}/tasks/${p.taskId}`, {
        method: 'PATCH',
        body: JSON.stringify(p.body),
      }),
    onSuccess: () => {
      setError(null);
      invalidateTasks();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.planning.taskUpdateFail);
    },
  });

  const deleteTask = useMutation({
    mutationFn: (taskId: string) =>
      apiVoid(`/events/${eventId}/tasks/${taskId}`, { method: 'DELETE' }),
    onSuccess: () => {
      setError(null);
      invalidateTasks();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.planning.taskDeleteFail);
    },
  });

  const createSch = useMutation({
    mutationFn: () =>
      apiJson<ScheduleItemRow>(`/events/${eventId}/schedule`, {
        method: 'POST',
        body: JSON.stringify({
          title: schTitle.trim(),
          startsAt: new Date(schStart).toISOString(),
          endsAt: new Date(schEnd).toISOString(),
          locationNote: schLoc.trim() || undefined,
        }),
      }),
    onSuccess: () => {
      setError(null);
      setSchTitle('');
      setSchStart('');
      setSchEnd('');
      setSchLoc('');
      invalidateSch();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.planning.schAddFail);
    },
  });

  const deleteSch = useMutation({
    mutationFn: (itemId: string) =>
      apiVoid(`/events/${eventId}/schedule/${itemId}`, { method: 'DELETE' }),
    onSuccess: () => {
      setError(null);
      invalidateSch();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.planning.schDeleteFail);
    },
  });

  const patchSch = useMutation({
    mutationFn: (p: { itemId: string; body: Record<string, unknown> }) =>
      apiJson<ScheduleItemRow>(`/events/${eventId}/schedule/${p.itemId}`, {
        method: 'PATCH',
        body: JSON.stringify(p.body),
      }),
    onSuccess: () => {
      setError(null);
      invalidateSch();
    },
    onError: (e) => {
      setError(e instanceof ApiError ? e.body.message : UK.planning.schUpdateFail);
    },
  });

  const tasksByStatus = useMemo(() => {
    const map: Record<EventTaskStatus, EventTaskRow[]> = {
      TODO: [],
      IN_PROGRESS: [],
      DONE: [],
    };
    for (const t of tasks) {
      const s = t.status as EventTaskStatus;
      if (map[s]) map[s].push(t);
      else map.TODO.push(t);
    }
    return map;
  }, [tasks]);

  const timeline = useMemo(
    () => [...schedule].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
    [schedule],
  );

  if (!eventId) {
    return <p className="error">{UK.planning.missingEvent}</p>;
  }

  return (
    <section className="page event-planning">
      <p className="breadcrumb">
        <Link to={`/events/${eventId}`}>← {ev?.title ?? UK.planning.eventFallback}</Link>
      </p>
      <h1>{UK.planning.title}</h1>
      {error && <p className="callout-error">{error}</p>}

      <div className="detail-card">
        <h2>{UK.planning.tasks}</h2>
        <div className="task-add-row">
          <input
            placeholder={UK.planning.newTaskPh}
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
          />
          <input
            type="datetime-local"
            value={newTaskDue}
            onChange={(e) => setNewTaskDue(e.target.value)}
          />
          <button
            type="button"
            disabled={createTask.isPending}
            onClick={() => {
              if (!newTaskTitle.trim()) {
                setError(UK.planning.taskTitleRequired);
                return;
              }
              createTask.mutate();
            }}
          >
            {UK.planning.add}
          </button>
        </div>

        {tasksLoading && <p className="muted">{UK.planning.loadingTasks}</p>}
        <div className="kanban">
          {TASK_COLUMNS.map((col) => (
            <div key={col.status} className="kanban-column">
              <h3>{col.label}</h3>
              <ul className="kanban-cards">
                {tasksByStatus[col.status].map((t) => (
                  <li key={t.id} className="kanban-card">
                    <TaskCard
                      task={t}
                      patchPending={patchTask.isPending}
                      onPatch={(body) => patchTask.mutate({ taskId: t.id, body })}
                      onDelete={() => {
                        if (window.confirm(UK.planning.deleteTaskConfirm)) deleteTask.mutate(t.id);
                      }}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="detail-card">
        <h2>{UK.planning.scheduleTitle}</h2>
        {schLoading && <p className="muted">{UK.planning.loadingSch}</p>}
        <ul className="timeline">
          {timeline.map((item) => (
            <li key={item.id} className="timeline-item">
              <ScheduleItemCard
                item={item}
                patchPending={patchSch.isPending}
                onPatch={(body) => patchSch.mutate({ itemId: item.id, body })}
                onDelete={() => {
                  if (window.confirm(UK.planning.removeBlockConfirm)) deleteSch.mutate(item.id);
                }}
              />
            </li>
          ))}
        </ul>

        <h3 className="subheading">{UK.planning.addBlock}</h3>
        <div className="form sch-add-form">
          <label className="field">
            <span>{UK.planning.schTitle}</span>
            <input value={schTitle} onChange={(e) => setSchTitle(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.planning.starts}</span>
            <input type="datetime-local" value={schStart} onChange={(e) => setSchStart(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.planning.ends}</span>
            <input type="datetime-local" value={schEnd} onChange={(e) => setSchEnd(e.target.value)} />
          </label>
          <label className="field">
            <span>{UK.planning.locNote}</span>
            <input value={schLoc} onChange={(e) => setSchLoc(e.target.value)} />
          </label>
          <button
            type="button"
            disabled={createSch.isPending}
            onClick={() => {
              if (!schTitle.trim() || !schStart || !schEnd) {
                setError(UK.planning.schError);
                return;
              }
              if (new Date(schEnd) <= new Date(schStart)) {
                setError(UK.planning.schTimeOrder);
                return;
              }
              createSch.mutate();
            }}
          >
            {UK.planning.addTimeline}
          </button>
        </div>
      </div>
    </section>
  );
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function TaskCard({
  task,
  patchPending,
  onPatch,
  onDelete,
}: {
  task: EventTaskRow;
  patchPending: boolean;
  onPatch: (body: Record<string, unknown>) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');
  const [dueAt, setDueAt] = useState(task.dueAt ? toLocalInput(task.dueAt) : '');

  if (editing) {
    return (
      <div>
        <label className="field">
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          <textarea
            rows={2}
            placeholder={UK.planning.taskDescription}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className="field">
          <input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
        </label>
        <button
          type="button"
          disabled={patchPending}
          onClick={() => {
            onPatch({
              title: title.trim(),
              description: description.trim() || null,
              dueAt: dueAt ? new Date(dueAt).toISOString() : null,
            });
            setEditing(false);
          }}
        >
          {UK.planning.saveTask}
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="kanban-card-head">
        <strong>{task.title}</strong>
        <button type="button" className="link-button" onClick={() => setEditing(true)}>
          {UK.planning.editTask}
        </button>
        <button type="button" className="link-button" onClick={onDelete}>
          {UK.planning.deleteTask}
        </button>
      </div>
      {task.description && <p className="small">{task.description}</p>}
      {task.dueAt && (
        <p className="muted small">
          {UK.planning.due} {new Date(task.dueAt).toLocaleString()}
        </p>
      )}
      <label className="field inline-field">
        <span className="sr-only">{UK.planning.statusSr}</span>
        <select
          value={task.status}
          disabled={patchPending}
          onChange={(e) => onPatch({ status: e.target.value })}
        >
          {TASK_COLUMNS.map((c) => (
            <option key={c.status} value={c.status}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

function ScheduleItemCard({
  item,
  patchPending,
  onPatch,
  onDelete,
}: {
  item: ScheduleItemRow;
  patchPending: boolean;
  onPatch: (body: Record<string, unknown>) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [startsAt, setStartsAt] = useState(toLocalInput(item.startsAt));
  const [endsAt, setEndsAt] = useState(toLocalInput(item.endsAt));
  const [locationNote, setLocationNote] = useState(item.locationNote ?? '');

  return (
    <>
      <div className="timeline-dot" />
      <div className="timeline-body">
        {editing ? (
          <div className="form">
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
            <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            <input
              value={locationNote}
              placeholder={UK.planning.locNote}
              onChange={(e) => setLocationNote(e.target.value)}
            />
            <button
              type="button"
              disabled={patchPending}
              onClick={() =>
                onPatch({
                  title: title.trim(),
                  startsAt: new Date(startsAt).toISOString(),
                  endsAt: new Date(endsAt).toISOString(),
                  locationNote: locationNote.trim() || null,
                })
              }
            >
              {UK.planning.saveSchedule}
            </button>
          </div>
        ) : (
          <>
            <strong>{item.title}</strong>
            <p className="muted small">
              {new Date(item.startsAt).toLocaleString()} — {new Date(item.endsAt).toLocaleString()}
            </p>
            {item.locationNote && <p className="small">{item.locationNote}</p>}
            <button type="button" className="link-button" onClick={() => setEditing(true)}>
              {UK.planning.editSchedule}
            </button>
            <button type="button" className="link-button" onClick={onDelete}>
              {UK.planning.remove}
            </button>
          </>
        )}
      </div>
    </>
  );
}

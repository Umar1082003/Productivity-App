"use client";

import { useState } from "react";
import type { TaskType } from "@/types/Types";
import PriorityBadge from "./PriorityBadge";
import { GripVertical, ChevronDown, ChevronRight } from "lucide-react";

type TaskBoardProps = {
  tasks: TaskType[];
  loadingTasks: boolean;
  updateTaskStatus: (id: string, newStatus: TaskType["status"]) => Promise<void>;
  handleViewTask: (task: TaskType) => void;
};

const columns: {
  title: string;
  status: TaskType["status"];
}[] = [
  { title: "To Do", status: "todo" },
  { title: "In Progress", status: "in-progress" },
  { title: "Completed", status: "completed" },
];

export default function TaskBoard({
  tasks,
  loadingTasks,
  updateTaskStatus,
  handleViewTask,
}: TaskBoardProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<
    TaskType["status"] | null
  >(null);
  const [collapsedColumns, setCollapsedColumns] = useState<
    Record<TaskType["status"], boolean>
  >({
    todo: false,
    "in-progress": false,
    completed: true,
  });
  const toggleColumn = (status: TaskType["status"]) => {
    setCollapsedColumns((prev) => ({
      ...prev,
      [status]: !prev[status],
    }));
  };

  const handleDragOver = (e: React.DragEvent, status: TaskType["status"]) => {
    e.preventDefault();
    setDragOverStatus(status);
  };

  const handleDrop = (newStatus: TaskType["status"]) => {
    if (!draggedTaskId) return;

    const draggedTask = tasks.find((task) => task.id === draggedTaskId);

    if (!draggedTask) {
      setDraggedTaskId(null);
      setDragOverStatus(null);
      return;
    }

    if (draggedTask.status !== newStatus) {
      updateTaskStatus(draggedTaskId, newStatus);
    }

    setDraggedTaskId(null);
    setDragOverStatus(null);
  };

  if (loadingTasks) {
    return <p className="text-gray-400">Loading tasks...</p>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {columns.map((column) => {
        const columnTasks = tasks.filter(
          (task) => task.status === column.status,
        );

        return (
          <div
            key={column.status}
            onDragOver={(e) => handleDragOver(e, column.status)}
            onDragLeave={() => setDragOverStatus(null)}
            onDrop={() => handleDrop(column.status)}
            className={`rounded-xl bg-[#090d13] border p-4 transition-all ${
              dragOverStatus === column.status
                ? "border-violet-500 bg-violet-500/10"
                : "border-white/5"
            }`}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-gray-200 font-semibold">{column.title}</h3>

              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-400">
                  {columnTasks.length}
                </span>

                <button
                  type="button"
                  onClick={() => toggleColumn(column.status)}
                  className="lg:hidden text-gray-400 hover:text-white cursor-pointer"
                  aria-label={`Toggle ${column.title} column`}
                >
                  {collapsedColumns[column.status] ? (
                    <ChevronRight size={18} />
                  ) : (
                    <ChevronDown size={18} />
                  )}
                </button>
              </div>
            </div>

            <div
              className={`flex flex-col gap-3 ${
                collapsedColumns[column.status] ? "hidden lg:flex" : ""
              }`}
            >
              {columnTasks.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-6">
                  No tasks here
                </p>
              ) : (
                columnTasks.map((task) => (
                  <div
                    key={task.id}
                    // draggable
                    // onDragStart={() => setDraggedTaskId(task.id)}
                    className="rounded-lg border border-white/5 bg-[#151a23] p-3 hover:border-white/10 transition-colors"
                  >
                    <div className="flex justify-end mb-2">
                      <div
                        draggable
                        onDragStart={() => setDraggedTaskId(task.id)}
                        onDragEnd={() => setDraggedTaskId(null)}
                        className="text-gray-500 hover:text-gray-200 cursor-grab active:cursor-grabbing"
                        title="Drag to change status"
                      >
                        <GripVertical size={18} />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleViewTask(task)}
                      className="text-left w-full cursor-pointer"
                    >
                      <p className="text-sm font-medium text-gray-200">
                        {task.title}
                      </p>

                      {task.description && (
                        <p className="text-xs text-gray-500 mt-2 line-clamp-2">
                          {task.description}
                        </p>
                      )}
                    </button>

                    <div className="flex justify-between items-center mt-4">
                      <PriorityBadge priority={task.priority} />

                      <select
                        value={task.status}
                        onChange={(e) =>
                          updateTaskStatus(
                            task.id,
                            e.target.value as TaskType["status"],
                          )
                        }
                        className="bg-[#202633] text-gray-300 text-xs rounded px-2 py-1 outline-none"
                      >
                        <option value="todo">To Do</option>
                        <option value="in-progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

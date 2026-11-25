"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";

import SideBar from "@/components/SideBar";
import TaskForm from "@/components/TaskForm";
import TaskList from "@/components/TaskList";
// import Pagenation from "@/components/Pagenation";
// supabase
import { supabase } from "@/lib/supabase";
// icons
import { IoMdNotificationsOutline } from "react-icons/io";
import { IoAddOutline } from "react-icons/io5";
import { MdOutlineSort } from "react-icons/md";
import { CiFilter, CiViewList } from "react-icons/ci";
// import { IoIosArrowUp } from "react-icons/io";
import { IoIosArrowDown } from "react-icons/io";
// shadcn ui
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
// types
import {
  TaskType,
  Subtask,
  TaskTab,
  SortOption,
  TaskView,
} from "@/types/Types";

import ViewTask from "@/components/ViewTask";
import TaskViewSwitcher from "@/components/TaskViewSwitcher";
import { Check } from "lucide-react";
import TaskBoard from "@/components/TaskBoard";

const sortLabels: Record<SortOption, string> = {
  "due-asc": "Due Date: Soonest",
  "due-desc": "Due Date: Latest",
  "priority-desc": "High to Low",
  "priority-asc": "Low to High",
  "created-desc": "Newest First",
  "created-asc": "Oldest First",
  "title-asc": "Title: A to Z",
  "title-desc": "Title: Z to A",
};

function TaskPage() {
  const [taskFormIsOpen, setTaskFormIsOpen] = useState(false);
  const [userTasks, setUserTasks] = useState<TaskType[]>([]);
  const [selectedTask, setSelectedTask] = useState<TaskType | null>(null);
  const [openViewTask, setOpenViewTask] = useState(false);

  const [IsNotlogin, setIsNotlogin] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);

  const [successMsg, setSuccessMsg] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);

  const [isEditing, setIsEditing] = useState(false);

  const [taskToDelete, setTaskToDelete] = useState<TaskType | null>(null);

  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtask, setNewSubtask] = useState<string>("");
  const [loadingSubtasks, setLoadingSubtasks] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<TaskTab>("all");
  const [priorityFilter, setPriorityFilter] = useState<
    "all" | TaskType["priority"]
  >("all");

  const [statusFilter, setStatusFilter] = useState<"all" | TaskType["status"]>(
    "all",
  );

  const [sortOption, setSortOption] = useState<SortOption>("created-desc");
  const [isSortLoaded, setIsSortLoaded] = useState(false);

  const [activeView, setActiveView] = useState<TaskView>("list");

  // get session
  useEffect(() => {
    const getSession = async () => {
      setSuccessMsg("");
      const {
        data: { session },
      } = await supabase.auth.getSession();
      console.log("SESSION:", session);
      if (session === null) {
        setIsNotlogin(true);
        console.log("the User is not logged in. Redirecting to login page.");
      } else {
        setIsNotlogin(false);
        setSuccessMsg("Account signed in successfully");
        console.log("User is logged in:", session.user);
      }
      setLoading(false);
    };
    getSession();
  }, []);

  // get tasks
  const getTasks = async () => {
    setLoadingTasks(true);
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      console.log("mafesh user", error);
      setLoadingTasks(false);
      return;
    }

    const { data: tasks, error: tasksError } = await supabase
      .from("tasks")
      .select("id, title, description, priority, status, due_date, created_at")
      .eq("user_id", data.user?.id);

    if (tasksError) {
      console.log(tasksError);
      setLoadingTasks(false);
    } else {
      console.log("tasks:", tasks);
      setLoadingTasks(false);
      setUserTasks(tasks);
    }
  };

  // delete task
  const deleteTask = async (id: string) => {
    setLoadingDelete(true);
    const getUser = await supabase.auth.getUser();
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("user_id", getUser.data.user?.id)
      .eq("id", id);

    if (error) {
      console.log(error);
      setLoadingDelete(false);
      return;
    }
    setUserTasks(userTasks.filter((task) => task.id !== id));

    setLoadingDelete(false);
    setTaskToDelete(null);
    setSelectedTask(null);
  };

  // complete Task >>> list view
  const completeTask = async (id: string, status: string) => {
    const getUser = await supabase.auth.getUser();

    const newStatus = status === "completed" ? "in-progress" : "completed";

    const { error } = await supabase
      .from("tasks")
      .update({ status: newStatus })
      .eq("user_id", getUser.data.user?.id)
      .eq("id", id);

    if (error) {
      console.log("task isn`t completed", error);
      return;
    }

    setUserTasks(
      userTasks.map((task) =>
        task.id === id ? { ...task, status: newStatus } : task,
      ),
    );
    setIsCompleted(true);
  };

  // update task status >>> board view
  const updateTaskStatus = async (
    id: string,
    newStatus: TaskType["status"],
  ) => {
    const getUser = await supabase.auth.getUser();

    const { error } = await supabase
      .from("tasks")
      .update({ status: newStatus })
      .eq("user_id", getUser.data.user?.id)
      .eq("id", id);

    if (error) {
      console.log("task isn`t completed", error);
      return;
    }

    setUserTasks((prevTasks) =>
      prevTasks.map((task) =>
        task.id === id ? { ...task, status: newStatus } : task,
      ),
    );
  };

  // update task
  const updateTask = async (Task: TaskType | null): Promise<boolean> => {
    const getUser = await supabase.auth.getUser();

    const { error } = await supabase
      .from("tasks")
      .update({
        title: Task?.title,
        description: Task?.description,
        priority: Task?.priority,
        status: Task?.status,
        due_date: Task?.due_date || null,
      })
      .eq("user_id", getUser.data.user?.id)
      .eq("id", Task?.id);

    if (error) {
      console.log(error);
      return false;
    }

    setUserTasks(
      userTasks.map((item) =>
        item.id === Task?.id
          ? {
              ...item,
              title: Task?.title,
              description: Task?.description,
              priority: Task?.priority,
              status: Task?.status,
              due_date: Task?.due_date || null,
            }
          : item,
      ),
    );
    return true;
  };

  // ***return***
  const fetchSubtasks = async () => {
    if (!selectedTask) return;
    setLoadingSubtasks(true);

    const { data: subtasks, error } = await supabase
      .from("subtasks")
      .select("*")
      .eq("task_id", selectedTask.id);

    if (error) {
      console.log(error);
      return;
    }

    setSubtasks(subtasks);
    setLoadingSubtasks(false);
    console.log(subtasks);
  };

  // complete subtasks
  const toogleSubtask = async (id: string, completed: boolean) => {
    console.log(completed);

    const newStatus = completed ? false : true;
    const { error } = await supabase
      .from("subtasks")
      .update({ completed: newStatus })
      .eq("id", id);

    if (error) {
      console.log(error);
      return;
    }

    setSubtasks(
      subtasks.map((prev) =>
        prev.id === id ? { ...prev, completed: newStatus } : prev,
      ),
    );
    console.log(newStatus);
  };
  // delete subtasks
  const deleteSubtask = async (id: string) => {
    const { error } = await supabase.from("subtasks").delete().eq("id", id);

    if (error) {
      console.log(error);
      return;
    }

    setSubtasks(subtasks.filter((subtask) => subtask.id !== id));
  };

  const addSubtask = async () => {
    if (!newSubtask || !selectedTask) return;

    const { data, error } = await supabase
      .from("subtasks")
      .insert({
        task_id: selectedTask.id,
        title: newSubtask,
        completed: false,
      })
      .select("*")
      .single();

    if (error) {
      console.log(error);
      return;
    }

    setSubtasks((prev) => [...prev, data]);
    setNewSubtask("");
  };

  const handleViewTask = (task: TaskType) => {
    console.log(task);
    setOpenViewTask(true);
    setSelectedTask(task);
  };

  useEffect(() => {
    const fetchTasks = async () => {
      getTasks();
    };

    fetchTasks();
  }, []);

  useEffect(() => {
    if (!selectedTask) return;
    const fetchSubtasksFunc = async () => {
      fetchSubtasks();
    };
    fetchSubtasksFunc();
  }, [selectedTask]);

  // due date
  const formatDueDate = (date: string | null) => {
    if (!date) return "No due date";

    return new Date(date).toLocaleString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const filteredTasks = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const query = searchQuery.trim().toLowerCase();

    return userTasks.filter((task) => {
      // Search by title or description
      const matchesSearch =
        task.title.toLowerCase().includes(query) ||
        (task.description ?? "").toLowerCase().includes(query);

      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;

      const matchesStatus =
        statusFilter === "all" || task.status === statusFilter;

      if (!matchesSearch || !matchesPriority || !matchesStatus) {
        return false;
      }

      // Completed tasks
      if (activeTab === "completed") {
        return task.status === "completed";
      }

      // Tasks without a due date
      if (!task.due_date) {
        return activeTab === "all";
      }

      const dueDate = new Date(task.due_date);
      dueDate.setHours(0, 0, 0, 0);

      // Today
      if (activeTab === "today") {
        return (
          task.status !== "completed" && dueDate.getTime() === today.getTime()
        );
      }

      // Upcoming
      if (activeTab === "upcoming") {
        return (
          task.status !== "completed" && dueDate.getTime() > today.getTime()
        );
      }

      // Overdue
      if (activeTab === "overdue") {
        return (
          task.status !== "completed" && dueDate.getTime() < today.getTime()
        );
      }

      return true;
    });
  }, [userTasks, searchQuery, activeTab, priorityFilter, statusFilter]);

  const taskCounts = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return {
      all: userTasks.length,

      today: userTasks.filter((task) => {
        if (task.status === "completed" || !task.due_date) return false;

        const dueDate = new Date(task.due_date);
        dueDate.setHours(0, 0, 0, 0);

        return dueDate.getTime() === today.getTime();
      }).length,

      upcoming: userTasks.filter((task) => {
        if (task.status === "completed" || !task.due_date) return false;
        const dueDate = new Date(task.due_date);
        dueDate.setHours(0, 0, 0, 0);
        return dueDate.getTime() > today.getTime();
      }).length,

      completed: userTasks.filter((task) => task.status === "completed").length,

      overdue: userTasks.filter((task) => {
        if (task.status === "completed" || !task.due_date) return false;
        const dueDate = new Date(task.due_date);
        dueDate.setHours(0, 0, 0, 0);
        return dueDate.getTime() < today.getTime();
      }).length,
    };
  }, [userTasks]);

  // sorting
  const priorityOrder = {
    high: 3,
    medium: 2,
    low: 1,
  };
  const sortedTasks = useMemo(() => {
    const tasks = [...filteredTasks];

    switch (sortOption) {
      case "priority-desc":
        return tasks.sort(
          (a, b) => priorityOrder[b.priority] - priorityOrder[a.priority],
        );

      case "priority-asc":
        return tasks.sort(
          (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
        );

      case "due-asc":
        return tasks.sort((a, b) => {
          if (!a.due_date && !b.due_date) return 0;
          if (!a.due_date) return 1;
          if (!b.due_date) return -1;

          return (
            new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
          );
        });

      case "due-desc":
        return tasks.sort((a, b) => {
          if (!a.due_date && !b.due_date) return 0;
          if (!a.due_date) return 1;
          if (!b.due_date) return -1;

          return (
            new Date(b.due_date).getTime() - new Date(a.due_date).getTime()
          );
        });

      case "created-desc":
        return tasks.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );

      case "created-asc":
        return tasks.sort((a, b) => {
          return (
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        });

      case "title-asc":
        return tasks.sort((a, b) => a.title.localeCompare(b.title));

      case "title-desc":
        return tasks.sort((a, b) => b.title.localeCompare(a.title));

      default:
        return tasks;
    }
  }, [filteredTasks, sortOption]);

  useEffect(() => {
    const savedSort = localStorage.getItem("tasks-sort-option");

    const validOptions: SortOption[] = [
      "due-asc",
      "due-desc",
      "priority-desc",
      "priority-asc",
      "created-desc",
      "created-asc",
      "title-asc",
      "title-desc",
    ];

    if (savedSort && validOptions.includes(savedSort as SortOption)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSortOption(savedSort as SortOption);
    }

    setIsSortLoaded(true);
  }, []);

  useEffect(() => {
    if (!isSortLoaded) return;

    localStorage.setItem("tasks-sort-option", sortOption);
  }, [sortOption, isSortLoaded]);

  return (
    <div>
      {loading ? (
        <div className="flex justify-center items-center h-screen font-extrabold text-6xl text-zinc-700">
          <p>Loading...</p>
        </div>
      ) : IsNotlogin ? (
        <>
          <div
            className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative m-3 text-center text-1xl capitalize font-bold"
            role="alert"
          >
            <p>The user is not logged in. Please go to the login page.</p>
            <Link href="/login" className="underline text-blue-500">
              Login
            </Link>
          </div>
          <h1 className="text-7xl font-extrabold text-zinc-800 whitespace-wrap px-0 text-center capitalize mt-0 md:mt-40">
            User is not logged in.
          </h1>
        </>
      ) : (
        <div className="flex w-full flex-col md:flex-row">
          <SideBar />
          <div className="min-w-0 w-full">
            {/* header */}
            <div className="mb-4 flex flex-col gap-3 border-b border-[#292936] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col">
                <h1 className="text-xl font-bold sm:text-2xl">
                  Task Management
                </h1>
              </div>
              <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 sm:flex sm:w-auto sm:gap-3">
                <input
                  type="text"
                  value={searchQuery}
                  placeholder="Search tasks..."
                  className="min-w-0 w-full rounded border border-[#292936] bg-[#101017] p-2 text-sm sm:w-44 lg:w-56"
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <IoMdNotificationsOutline
                  size={25}
                  className="shrink-0 cursor-pointer"
                />
                <button
                  onClick={() => setTaskFormIsOpen(true)}
                  className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#8B5CF6] px-3 py-2 text-sm font-semibold text-white transition-colors duration-300 hover:bg-[#8B5CF6]/80 sm:px-4"
                >
                  <IoAddOutline size={21} />
                  <span className="hidden sm:inline">Add Task</span>
                </button>
              </div>
            </div>

            {/* form header */}
            <div className="mb-4 flex flex-col gap-3 border-b border-[#292936] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 w-full items-start gap-2 xl:w-auto">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="outline"
                        className="min-w-28 w-full xl:hidden"
                      >
                        <span className="capitalize">{activeTab}</span>
                        <span className="rounded-full bg-gray-600/50 px-1 py-1 text-xs text-gray-300">
                          {taskCounts[activeTab]}
                        </span>
                        <IoIosArrowDown size={18} />
                      </Button>
                    }
                  />
                  <DropdownMenuContent>
                    {(
                      [
                        "all",
                        "today",
                        "upcoming",
                        "completed",
                        "overdue",
                      ] as TaskTab[]
                    ).map((tab) => (
                      <DropdownMenuItem
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className="justify-between"
                      >
                        <span className="capitalize">{tab}</span>
                        <div className="flex items-center">
                          <span className="">
                            {tab === activeTab && <Check size={16} />}
                          </span>
                          <span className="ml-2 rounded-full bg-gray-600/30 px-2 py-1 text-xs">
                            {taskCounts[tab]}
                          </span>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                <div className="hidden gap-2 xl:flex">
                  <Button
                    onClick={() => setActiveTab("all")}
                    variant="outline"
                    className={`${activeTab === "all" ? "activeBtnFormHeader" : ""} shrink-0 cursor-pointer px-3 sm:px-4`}
                  >
                    All
                    <span className="rounded-full bg-gray-600/50 p-1 text-xs text-gray-300">
                      {taskCounts.all}
                    </span>
                  </Button>
                  <Button
                    onClick={() => setActiveTab("today")}
                    variant="outline"
                    className={`${activeTab === "today" ? "activeBtnFormHeader" : ""} shrink-0 cursor-pointer px-3 sm:px-4`}
                  >
                    Today
                    <span className="rounded-full bg-blue-600/20 p-1 text-xs text-blue-500">
                      {taskCounts.today}
                    </span>
                  </Button>
                  <Button
                    onClick={() => setActiveTab("upcoming")}
                    variant="outline"
                    className={`${activeTab === "upcoming" ? "activeBtnFormHeader" : ""} shrink-0 cursor-pointer px-3 sm:px-4`}
                  >
                    Upcoming
                    <span className="rounded-full bg-blue-600/20 p-1 text-xs text-blue-500">
                      {taskCounts.upcoming}
                    </span>
                  </Button>
                  <Button
                    onClick={() => setActiveTab("completed")}
                    variant="outline"
                    className={`${activeTab === "completed" ? "activeBtnFormHeader" : ""} shrink-0 cursor-pointer px-3 sm:px-4`}
                  >
                    Completed
                    <span className="rounded-full bg-green-600/20 p-1 text-xs text-green-500">
                      {taskCounts.completed}
                    </span>
                  </Button>
                  <Button
                    onClick={() => setActiveTab("overdue")}
                    variant="outline"
                    className={`${activeTab === "overdue" ? "activeBtnFormHeader" : ""} shrink-0 cursor-pointer px-3 sm:px-4`}
                  >
                    Overdue
                    <span className="rounded-full bg-red-600/20 p-1 text-xs text-red-500">
                      {taskCounts.overdue}
                    </span>
                  </Button>
                </div>
              </div>

              <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:justify-end sm:grid-cols-2">
                <div className="shrink-0">
                  <TaskViewSwitcher
                    activeView={activeView}
                    onViewChange={setActiveView}
                  />
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger
                  aria-label={
                    priorityFilter !== "all" || statusFilter !== "all"
                      ? "Filter, active filters applied"
                      : "Filter"
                  }
                    render={
                      <Button
                        variant="outline"
                        className="relative w-full p-3 sm:w-auto"
                      >
                        <CiFilter size={20} />
                        {priorityFilter !== "all" || statusFilter !== "all" ? (
                          <span className="w-2 h-2 rounded-full bg-violet-500 absolute left-0 top-0" />
                        ) : null}
                        <span className="hidden sm:inline">Filter</span>
                        <IoIosArrowDown size={20} />
                      </Button>
                    }
                  />
                  <DropdownMenuContent className="w-52 p-2">
                    <p className="text-xs text-gray-400 px-2 py-1">Priority</p>

                    {(["all", "high", "medium", "low"] as const).map(
                      (priority) => (
                        <DropdownMenuItem
                          key={priority}
                          onClick={() => setPriorityFilter(priority)}
                          className="flex justify-between"
                        >
                          <span>
                            {priority === "all" ? "All Priorities" : priority}
                          </span>
                          <span>
                            {priorityFilter === priority && <Check size={16} />}
                          </span>
                        </DropdownMenuItem>
                      ),
                    )}

                    <div className="h-px bg-border my-2" />

                    <p className="text-xs text-gray-400 px-2 py-1">Status</p>

                    {(["all", "todo", "in-progress", "completed"] as const).map(
                      (status) => (
                        <DropdownMenuItem
                          key={status}
                          onClick={() => setStatusFilter(status)}
                          className="flex justify-between"
                        >
                          <span>
                            {status === "all"
                              ? "All Statuses"
                              : status === "todo"
                                ? "To Do"
                                : status === "in-progress"
                                  ? "In Progress"
                                  : "Completed"}
                          </span>
                          <span>
                            {statusFilter === status && <Check size={16} />}
                          </span>
                        </DropdownMenuItem>
                      ),
                    )}
                    {(priorityFilter !== "all" || statusFilter !== "all") && (
                      <>
                        <div className="h-px bg-border my-2" />

                        <DropdownMenuItem
                          onClick={() => {
                            setPriorityFilter("all");
                            setStatusFilter("all");
                          }}
                          className="text-red-400 focus:text-red-400"
                        >
                          Reset Filters
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="outline"
                        className="w-full min-w-0 p-3 sm:w-auto"
                      >
                        <MdOutlineSort size={20} />
                        <span className="truncate">
                          {sortLabels[sortOption]}
                        </span>
                        <IoIosArrowDown size={20} />
                      </Button>
                    }
                  />

                  <DropdownMenuContent>
                    <DropdownMenuItem
                      className="flex justify-between"
                      onClick={() => setSortOption("due-asc")}
                    >
                      Due Date: Soonest
                      {sortOption === "due-asc" && <Check size={16} />}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="flex justify-between"
                      onClick={() => setSortOption("due-desc")}
                    >
                      Due Date: Latest
                      {sortOption === "due-desc" && <Check size={16} />}
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      className="flex justify-between"
                      onClick={() => setSortOption("priority-desc")}
                    >
                      Priority: High to Low
                      {sortOption === "priority-desc" && <Check size={16} />}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="flex justify-between"
                      onClick={() => setSortOption("priority-asc")}
                    >
                      Priority: Low to High
                      {sortOption === "priority-asc" && <Check size={16} />}
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      className="flex justify-between"
                      onClick={() => setSortOption("created-desc")}
                    >
                      Created: Newest First
                      {sortOption === "created-desc" && <Check size={16} />}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="flex justify-between"
                      onClick={() => setSortOption("created-asc")}
                    >
                      Created: Oldest First
                      {sortOption === "created-asc" && <Check size={16} />}
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      className="flex justify-between"
                      onClick={() => setSortOption("title-asc")}
                    >
                      Title: A to Z
                      {sortOption === "title-asc" && <Check size={16} />}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="flex justify-between"
                      onClick={() => setSortOption("title-desc")}
                    >
                      Title: Z to A
                      {sortOption === "title-desc" && <Check size={16} />}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                {/* look for soonest sorting it's been show the deadlines tasks too. it should be show only the tasks that didn't done. */}
              </div>
            </div>

            {/* task list */}
            {activeView === "list" && (
              <TaskList
                userTasks={sortedTasks}
                deleteTask={deleteTask}
                completeTask={completeTask}
                isCompleted={isCompleted}
                handleViewTask={handleViewTask}
                setOpenViewTask={setOpenViewTask}
                openViewTask={openViewTask}
                taskToDelete={taskToDelete}
                setTaskToDelete={setTaskToDelete}
                loadingTasks={loadingTasks}
                loadingDelete={loadingDelete}
                formatDueDate={formatDueDate}
                filteredTasks={filteredTasks}
              />
            )}
            {activeView === "board" && (
              <TaskBoard
                tasks={sortedTasks}
                loadingTasks={loadingTasks}
                updateTaskStatus={updateTaskStatus}
                handleViewTask={handleViewTask}
              />
            )}
            {taskFormIsOpen && (
              <TaskForm
                setTaskFormIsOpen={setTaskFormIsOpen}
                getTasks={getTasks}
              />
            )}
            <ViewTask
              selectedTask={selectedTask}
              setSelectedTask={setSelectedTask}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              updateTask={updateTask}
              deleteTask={deleteTask}
              taskToDelete={taskToDelete}
              setTaskToDelete={setTaskToDelete}
              formatDueDate={formatDueDate}
              subtasks={subtasks}
              setSubtasks={setSubtasks}
              toogleSubtask={toogleSubtask}
              deleteSubtask={deleteSubtask}
              addSubtask={addSubtask}
              newSubtask={newSubtask}
              setNewSubtask={setNewSubtask}
              loadingSubtasks={loadingSubtasks}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default TaskPage;

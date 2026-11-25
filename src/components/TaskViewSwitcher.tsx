import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { IoIosArrowDown } from "react-icons/io";
import { CiViewBoard, CiViewList } from "react-icons/ci";
import { LayoutGrid } from "lucide-react";

import type { TaskView } from "@/types/Types";

type TaskViewSwitcherProps = {
  activeView: TaskView;
  onViewChange: (view: TaskView) => void;
};

export default function TaskViewSwitcher({
  activeView,
  onViewChange,
}: TaskViewSwitcherProps) {
  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button className="capitalize w-full" variant="outline">
              {activeView === "board" ? (
                <CiViewBoard size={18} />
              ) : (
                <CiViewList size={18} />
              )}
              {activeView}
              <IoIosArrowDown size={18} />
            </Button>
          }
        />

        <DropdownMenuContent>
          <DropdownMenuItem
            className={activeView === "list" ? "activeBtnFormHeader" : ""}
            onClick={() => onViewChange("list")}
          >
            <span>List</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onViewChange("board")}
            className={activeView === "board" ? "activeBtnFormHeader" : ""}
          >
            <span>Board</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

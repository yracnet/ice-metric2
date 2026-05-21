import React from "react";

export interface GroupOption {
  value: string;
  label: string;
}

type SetGroups =
  | ((groups: string[]) => void)
  | ((updater: (prev: string[]) => string[]) => void);

interface GroupFilterProps {
  groupOptions: GroupOption[];
  selectedGroups: string[];
  setSelectedGroups: SetGroups;
  label?: string;
}

const GROUP_ALL: string = "__all__";

export const GroupFilter: React.FC<GroupFilterProps> = ({
  groupOptions,
  selectedGroups,
  setSelectedGroups,
  label = "Grupo:",
}) => (
  <div className="group-filter-toolbar">
    <label>{label}</label>
    <div style={{ display: "flex", gap: "1em", flexWrap: "wrap" }}>
      {groupOptions.map((option) => (
        <label
          key={option.value}
          style={{ display: "flex", alignItems: "center", gap: "0.25em" }}
        >
          <input
            type="checkbox"
            checked={selectedGroups.includes(option.value)}
            onChange={(e) => {
              if (e.target.checked) {
                if (option.value === GROUP_ALL) {
                  //@ts-ignore
                  setSelectedGroups([GROUP_ALL]);
                } else {
                  //@ts-ignore
                  setSelectedGroups((prev) => {
                    return prev
                      .filter((g) => g !== GROUP_ALL)
                      .concat(option.value);
                  });
                }
              } else {
                //@ts-ignore
                setSelectedGroups((prev) => {
                  return prev.filter((g) => g !== option.value);
                });
              }
            }}
            disabled={option.value === GROUP_ALL && selectedGroups.length > 1}
          />
          {option.label}
        </label>
      ))}
    </div>
  </div>
);

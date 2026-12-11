import React, { useMemo } from "react";
import { Pill } from "lucide-react";
import { CATEGORIES } from "../utils/formatters.js";
import { MedicinesPage } from "./MedicinesPage.jsx";

export function CategoriesPage(props) {
  const { category, setCategory, medicines, onResetFilters } = props;

  const summaries = useMemo(
    () =>
      CATEGORIES.map(name => {
        const items = medicines.filter(m => m.category === name);
        return {
          name,
          count: items.length,
          units: items.reduce((s, m) => s + Number(m.quantity || 0), 0)
        };
      }),
    [medicines]
  );

  const categoryCards = (
    <div className="category-cards-grid">
      {summaries.map(cat => {
        const active = category === cat.name;
        return (
          <button
            key={cat.name}
            type="button"
            className={`category-tile ${active ? "selected" : ""}`}
            onClick={() => setCategory(active ? "all" : cat.name)}
          >
            <div className="category-tile-icon">
              <Pill size={17} />
            </div>
            <div className="category-tile-body">
              <strong>{cat.name}</strong>
              <small>{cat.units.toLocaleString("en-IN")} units</small>
            </div>
            <span className="category-tile-count">{cat.count}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <MedicinesPage
      {...props}
      title={category === "all" ? "Medicine Categories" : category}
      subtitle="Select a category card below to filter inventory records by pharmaceutical form."
      categoryHeaderContent={categoryCards}
      onResetFilters={onResetFilters}
    />
  );
}

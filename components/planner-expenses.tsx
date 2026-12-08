import { useState } from "react"
import { CircleDollarSign, Filter, Plus, Receipt, Tag, Tags } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { formatCurrency, formatDateShort, monthLabel } from "@/components/planner-data"
import { EmptyState, ExpenseRow, MetricCard, SectionHeader } from "@/components/planner-shared"
import type { Expense, PlannerData } from "@/components/planner-types"

export function PlannerExpenses({
  data,
  today,
  onAdd,
  onEdit,
  onDelete,
  onManageCategories,
}: {
  data: PlannerData
  today: string
  onAdd: () => void
  onEdit: (expense: Expense) => void
  onDelete: (id: string) => void
  onManageCategories: () => void
}) {
  const currentMonth = today.slice(0, 7)
  const [period, setPeriod] = useState(currentMonth)
  const monthKeys = Array.from(new Set([currentMonth, ...data.expenses.map((expense) => expense.date.slice(0, 7))])).sort().reverse()
  const years = Array.from(new Set(monthKeys.map((month) => month.slice(0, 4))))
  const periodGroups = years.map((year) => ({
    year,
    items: [
      { value: year, label: `${year} (full year)` },
      ...monthKeys.filter((month) => month.startsWith(year)).map((month) => ({ value: month, label: monthLabel(month) })),
    ],
  }))
  const periodItems = [{ value: "all", label: "All time" }, ...periodGroups.flatMap((group) => group.items)]
  const activePeriod = periodItems.some((item) => item.value === period) ? period : currentMonth
  const periodName = activePeriod === "all" ? "all time" : activePeriod.length === 4 ? activePeriod : monthLabel(activePeriod)
  const monthExpenses = data.expenses
    .filter((expense) => activePeriod === "all" || expense.date.startsWith(activePeriod))
    .sort((a, b) => b.date.localeCompare(a.date))
  const allExpenses = monthExpenses
  const [view, setView] = useState<"list" | "month" | "category">("list")
  const allTotal = allExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const groupBy = (keyOf: (expense: Expense) => string) => Object.entries(
    allExpenses.reduce<Record<string, Expense[]>>((groups, expense) => {
      (groups[keyOf(expense)] ??= []).push(expense)
      return groups
    }, {}),
  ).map(([key, items]) => ({ key, items, total: items.reduce((sum, expense) => sum + expense.amount, 0) }))
  const groups = view === "category"
    ? groupBy((expense) => expense.category)
      .sort((a, b) => b.total - a.total)
      .map((group) => ({
        ...group,
        label: group.key,
        detail: `${allTotal ? Math.round((group.total / allTotal) * 100) : 0}% of total`,
      }))
    : groupBy((expense) => expense.date.slice(0, 7))
      .sort((a, b) => b.key.localeCompare(a.key))
      .map((group) => {
        const byCategory = group.items.reduce<Record<string, number>>((totals, expense) => {
          totals[expense.category] = (totals[expense.category] ?? 0) + expense.amount
          return totals
        }, {})
        const [topName, topAmount] = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0] ?? []
        return { ...group, label: monthLabel(group.key), detail: topName ? `Top: ${topName} (${formatCurrency(topAmount)})` : "" }
      })
  const total = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const average = monthExpenses.length ? total / monthExpenses.length : 0
  const totalsByCategory = monthExpenses.reduce<Record<string, number>>((totals, expense) => {
    totals[expense.category] = (totals[expense.category] ?? 0) + expense.amount
    return totals
  }, {})
  const categoryRows = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1])
  const topCategory = categoryRows[0]

  const [excluded, setExcluded] = useState<string[]>([])
  const [excludeScope, setExcludeScope] = useState<"period" | "all">("all")
  const scopeExpenses = excludeScope === "all" ? data.expenses : monthExpenses
  const scopeTotals = Object.entries(scopeExpenses.reduce<Record<string, number>>((totals, expense) => {
    totals[expense.category] = (totals[expense.category] ?? 0) + expense.amount
    return totals
  }, {})).sort((a, b) => b[1] - a[1])
  const scopeTotal = scopeExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const excludedTotal = scopeExpenses.filter((expense) => excluded.includes(expense.category)).reduce((sum, expense) => sum + expense.amount, 0)
  const includedCount = scopeExpenses.filter((expense) => !excluded.includes(expense.category)).length

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Spending overview"
        description={`Your recorded spending for ${periodName}.`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Select items={periodItems} value={activePeriod} onValueChange={(value) => {
              if (typeof value === "string" && periodItems.some((item) => item.value === value)) setPeriod(value)
            }}>
              <SelectTrigger className="w-48" aria-label="Period"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All time</SelectItem>
                </SelectGroup>
                {periodGroups.map((group) => (
                  <SelectGroup key={group.year}>
                    <SelectSeparator />
                    <SelectLabel>{group.year}</SelectLabel>
                    {group.items.map((item) => (
                      <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={onManageCategories}><Tags data-icon="inline-start" aria-hidden="true" />Categories</Button>
            <Button onClick={onAdd}><Plus data-icon="inline-start" aria-hidden="true" />Add expense</Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard label={activePeriod === "all" ? "Spent (all time)" : `Spent in ${periodName}`} value={formatCurrency(total)} caption={`${monthExpenses.length} recorded ${monthExpenses.length === 1 ? "purchase" : "purchases"}`} icon={CircleDollarSign} />
        <MetricCard label="Average entry" value={formatCurrency(average)} caption="Per recorded purchase" icon={Receipt} />
        <MetricCard label="Top category" value={topCategory?.[0] ?? "—"} caption={topCategory ? formatCurrency(topCategory[1]) : "Add an expense to get started"} icon={Tag} />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2"><Filter aria-hidden="true" className="size-4 text-primary" />Spending excluding categories</CardTitle>
            <CardDescription className="mt-1">Tap categories to leave them out, e.g. exclude &ldquo;bill&rdquo; to see everything else.</CardDescription>
          </div>
          <div role="group" aria-label="Exclusion scope" className="flex gap-1 rounded-lg bg-muted p-1">
            <Button type="button" size="xs" variant={excludeScope === "all" ? "default" : "ghost"} aria-pressed={excludeScope === "all"} onClick={() => setExcludeScope("all")}>All time</Button>
            <Button type="button" size="xs" variant={excludeScope === "period" ? "default" : "ghost"} aria-pressed={excludeScope === "period"} onClick={() => setExcludeScope("period")}>
              {activePeriod === "all" ? "Selected period" : periodName}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-0">
          {scopeTotals.length ? (
            <>
              <div role="group" aria-label="Categories to exclude" className="flex flex-wrap gap-2">
                {scopeTotals.map(([category, amount]) => {
                  const isExcluded = excluded.includes(category)
                  return (
                    <Button
                      key={category}
                      type="button"
                      size="sm"
                      variant={isExcluded ? "destructive" : "outline"}
                      aria-pressed={isExcluded}
                      aria-label={`${isExcluded ? "Include" : "Exclude"} ${category}`}
                      onClick={() => setExcluded((current) => isExcluded ? current.filter((item) => item !== category) : [...current, category])}
                    >
                      <span className={isExcluded ? "line-through" : undefined}>{category}</span>
                      <span className="tabular-nums opacity-70">{formatCurrency(amount)}</span>
                    </Button>
                  )
                })}
                {excluded.length ? <Button type="button" size="sm" variant="ghost" onClick={() => setExcluded([])}>Clear</Button> : null}
              </div>
              <dl aria-live="polite" className="grid grid-cols-1 gap-3 rounded-xl bg-muted/50 p-4 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {excluded.length ? `Total excluding ${excluded.join(", ")}` : "Total (nothing excluded)"}
                  </dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-primary">{formatCurrency(scopeTotal - excludedTotal)}</dd>
                  <dd className="text-xs text-muted-foreground">{includedCount} {includedCount === 1 ? "entry" : "entries"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Excluded amount</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums">{formatCurrency(excludedTotal)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Overall {excludeScope === "all" ? "(all time)" : `(${periodName})`}</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums">{formatCurrency(scopeTotal)}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No expenses in this range yet.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[0.72fr_1.28fr]">
        <Card>
          <CardHeader>
            <CardTitle>By category</CardTitle>
            <CardDescription>What makes up the total for {periodName}.</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {categoryRows.length ? (
              <div className="divide-y divide-border/70">
                {categoryRows.map(([category, amount]) => {
                  const entryCount = monthExpenses.filter((expense) => expense.category === category).length
                  return (
                    <div key={category} className="flex items-center justify-between gap-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                          <Receipt aria-hidden="true" className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{category}</p>
                          <p className="text-xs text-muted-foreground">
                            {entryCount} {entryCount === 1 ? "entry" : "entries"}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 font-semibold tabular-nums">{formatCurrency(amount)}</p>
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyState
                icon={Receipt}
                title="Nothing to break down"
                description="Your category summary will appear after your first expense."
                action={<Button size="sm" onClick={onAdd}>Add expense</Button>}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle>All expenses</CardTitle>
              <CardDescription className="mt-1">
                {view === "list" ? "Most recent entries first." : view === "month" ? "Grouped by month, newest first." : "Grouped by category, largest total first."}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <div role="group" aria-label="Expense view" className="flex gap-1 rounded-lg bg-muted p-1">
                <Button type="button" size="xs" variant={view === "list" ? "default" : "ghost"} aria-pressed={view === "list"} onClick={() => setView("list")}>List</Button>
                <Button type="button" size="xs" variant={view === "month" ? "default" : "ghost"} aria-pressed={view === "month"} onClick={() => setView("month")}>By month</Button>
                <Button type="button" size="xs" variant={view === "category" ? "default" : "ghost"} aria-pressed={view === "category"} onClick={() => setView("category")}>By category</Button>
              </div>
              <Badge variant="secondary">{allExpenses.length} total</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {allExpenses.length && view !== "list" ? (
              <div className="space-y-5">
                {groups.map(({ key, label, detail, items, total: groupTotal }, groupIndex) => (
                  <section key={key} aria-labelledby={`expense-group-${groupIndex}`}>
                    <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-2">
                      <div className="min-w-0">
                        <h3 id={`expense-group-${groupIndex}`} className="truncate text-sm font-semibold">{label}</h3>
                        <p className="text-xs text-muted-foreground">
                          {items.length} {items.length === 1 ? "entry" : "entries"}{detail ? ` · ${detail}` : ""}
                        </p>
                      </div>
                      <p className="shrink-0 font-semibold tabular-nums">{formatCurrency(groupTotal)}</p>
                    </div>
                    <div className="divide-y divide-border/70">
                      {items.map((expense) => (
                        <ExpenseRow key={expense.id} expense={expense} onEdit={onEdit} onDelete={onDelete} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ) : allExpenses.length ? (
              <div>
                {allExpenses.map((expense, index) => (
                  <div key={expense.id}>
                    <ExpenseRow expense={expense} onEdit={onEdit} onDelete={onDelete} />
                    {index < allExpenses.length - 1 ? <Separator /> : null}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CircleDollarSign}
                title="Start tracking your spending"
                description="Add a purchase to see where your money goes over the month."
                action={<Button size="sm" onClick={onAdd}><Plus data-icon="inline-start" aria-hidden="true" />Add expense</Button>}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

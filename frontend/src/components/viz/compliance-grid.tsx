import type { Application } from "@/lib/api-types";
import { TimeBadge } from "@/components/portfolio/time-badge";

/** Applications (rows) against compliance frameworks (columns); a filled cell is an obligation. */
export function ComplianceGrid({ apps, frameworks }: { apps: Application[]; frameworks: string[] }) {
  const rows = apps.filter((a) => a.compliance_requirements?.length);
  return (
    <div className="overflow-x-auto" data-lenis-prevent-wheel>
      <table className="w-full border-separate border-spacing-1 text-sm">
        <thead>
          <tr>
            <th scope="col" className="text-left text-label text-secondary">Application</th>
            {frameworks.map((f) => (
              <th key={f} scope="col" className="px-1 text-center text-label text-secondary">{f}</th>
            ))}
            <th scope="col" className="text-left text-label text-secondary">TIME</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id}>
              <th scope="row" className="pr-3 text-left font-medium whitespace-nowrap">{a.name}</th>
              {frameworks.map((f) => {
                const on = a.compliance_requirements!.includes(f);
                return (
                  <td key={f} className="p-0">
                    <span
                      className={on ? "block h-8 min-w-14 rounded-xs bg-accent" : "block h-8 min-w-14 rounded-xs bg-muted"}
                      aria-label={on ? `${f} applies` : `${f} does not apply`}
                      role="img"
                    />
                  </td>
                );
              })}
              <td className="pl-2"><TimeBadge category={a.time_category} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

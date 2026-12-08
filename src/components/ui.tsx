import { AlertTriangle, Info, Loader2, RotateCcw } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode, SelectHTMLAttributes, InputHTMLAttributes } from 'react';
import { useId } from 'react';
import { useI18n } from '../i18n';

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'sun';
const btnStyles: Record<BtnVariant, string> = {
  primary: 'bg-forest-800 text-white hover:bg-forest-700 shadow-sm',
  secondary: 'bg-white text-forest-800 border-2 border-forest-800 hover:bg-leaf-50',
  ghost: 'text-forest-800 hover:bg-leaf-50',
  danger: 'bg-white text-red-700 border-2 border-red-200 hover:bg-red-50',
  sun: 'bg-sun-400 text-forest-950 hover:brightness-105 shadow-sm',
};

export function Button({
  variant = 'primary', loading, icon, children, className = '', ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; loading?: boolean; icon?: ReactNode }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 min-h-[48px] font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed ${btnStyles[variant]} ${className}`}
    >
      {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function Field({ label, help, error, optional, children, htmlFor }: {
  label: string; help?: string; error?: string; optional?: boolean; children: ReactNode; htmlFor?: string;
}) {
  const { t } = useI18n();
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block font-semibold text-ink">
        {label}
        {optional && <span className="ml-2 text-sm font-normal text-muted">({t('common.optional')})</span>}
      </label>
      {children}
      {help && !error && <p className="text-sm text-muted">{help}</p>}
      {error && <p className="text-sm font-medium text-red-700" role="alert">{error}</p>}
    </div>
  );
}

export function TextInput({ label, help, error, optional, ...rest }: InputHTMLAttributes<HTMLInputElement> & {
  label: string; help?: string; error?: string; optional?: boolean;
}) {
  const id = useId();
  return (
    <Field label={label} help={help} error={error} optional={optional} htmlFor={id}>
      <input id={id} className="field" aria-invalid={!!error} {...rest} />
    </Field>
  );
}

export function SelectInput({ label, help, error, optional, options, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string; help?: string; error?: string; optional?: boolean; options: { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <Field label={label} help={help} error={error} optional={optional} htmlFor={id}>
      <select id={id} className="field appearance-auto" aria-invalid={!!error} {...rest}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

/** Large tappable choice chips, easier than dropdowns for low-literacy users. */
export function ChoiceGroup<T extends string>({ label, value, options, onChange, optional, columns = 3 }: {
  label: string; value: T; options: { value: T; label: string; icon?: ReactNode }[]; onChange: (v: T) => void; optional?: boolean; columns?: 2 | 3 | 4;
}) {
  const { t } = useI18n();
  const cols = { 2: 'grid-cols-2', 3: 'grid-cols-2 sm:grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[columns];
  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold text-ink mb-1.5">
        {label}
        {optional && <span className="ml-2 text-sm font-normal text-muted">({t('common.optional')})</span>}
      </legend>
      <div className={`grid gap-2 ${cols}`} role="radiogroup">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              type="button"
              key={o.value}
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 min-h-[48px] text-left text-[0.95rem] font-medium transition ${on ? 'border-leaf-500 bg-leaf-50 text-forest-900' : 'border-beige-200 bg-white text-ink hover:border-leaf-400'}`}
            >
              {o.icon}
              <span>{o.label}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Badge({ children, tone = 'green', className = '' }: { children: ReactNode; tone?: 'green' | 'sun' | 'soil' | 'red' | 'gray' | 'blue'; className?: string }) {
  const tones = {
    green: 'bg-leaf-100 text-forest-800', sun: 'bg-amber-100 text-amber-900', soil: 'bg-beige-100 text-soil-700',
    red: 'bg-red-100 text-red-800', gray: 'bg-gray-100 text-gray-700', blue: 'bg-sky-100 text-sky-800',
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold ${tones[tone]} ${className}`}>{children}</span>;
}

export function Notice({ tone = 'info', title, children, action }: { tone?: 'info' | 'warn' | 'error'; title?: string; children?: ReactNode; action?: ReactNode }) {
  const s = {
    info: 'bg-sky-50 border-sky-200 text-sky-900', warn: 'bg-amber-50 border-amber-200 text-amber-900', error: 'bg-red-50 border-red-200 text-red-900',
  }[tone];
  const Icon = tone === 'info' ? Info : AlertTriangle;
  return (
    <div className={`flex gap-3 rounded-xl border p-4 ${s}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon className="h-5 w-5 mt-0.5 shrink-0" aria-hidden />
      <div className="space-y-1 min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-[0.95rem]">{children}</div>}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <Notice tone="error" title={message} action={onRetry && (
      <Button variant="secondary" onClick={onRetry} icon={<RotateCcw className="h-4 w-4" />}>{t('common.retry')}</Button>
    )} />
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-forest-800" role="status">
      <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
      {label && <span className="font-medium">{label}</span>}
    </div>
  );
}

export function SectionTitle({ title, sub, icon }: { title: string; sub?: string; icon?: ReactNode }) {
  return (
    <div className="mb-5">
      <h2 className="flex items-center gap-2 text-2xl sm:text-3xl font-bold text-forest-900">{icon}{title}</h2>
      {sub && <p className="mt-1 text-muted max-w-3xl">{sub}</p>}
    </div>
  );
}

export function ScoreRing({ score, size = 72 }: { score: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? '#2f8a3e' : score >= 55 ? '#d99a1e' : '#c2410c';
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`${score}/100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#ebe1cb" strokeWidth="7" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="7" fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: 'stroke-dashoffset .8s ease' }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-forest-900">{score}</span>
    </div>
  );
}

export function Stat({ label, value, sub, tone = 'default' }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'default' | 'good' | 'bad' }) {
  const color = tone === 'good' ? 'text-leaf-600' : tone === 'bad' ? 'text-red-700' : 'text-forest-900';
  return (
    <div className="rounded-xl bg-beige-50 border border-beige-200 p-3.5">
      <p className="text-sm text-muted">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-muted mt-0.5">{sub}</p>}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; icon?: ReactNode }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl bg-beige-100 p-1 no-print" role="tablist">
      {tabs.map((tb) => (
        <button key={tb.id} role="tab" aria-selected={value === tb.id} onClick={() => onChange(tb.id)}
          className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 min-h-[44px] font-semibold transition ${value === tb.id ? 'bg-white text-forest-900 shadow-sm' : 'text-muted hover:text-forest-800'}`}>
          {tb.icon}{tb.label}
        </button>
      ))}
    </div>
  );
}

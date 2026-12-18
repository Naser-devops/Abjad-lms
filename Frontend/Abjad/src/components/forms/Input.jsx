import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../common/Button'
import ErrorMessage from '../feedback/ErrorMessage'

// Keep native controls and forward React 19 refs, including register() from React Hook Form.
export default function Input({
  as: Control = 'input', label, id, type, hint, error, required, disabled, className = '',
  'aria-describedby': describedBy, ...props
}) {
  const unique = useId()
  const field = id || unique
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const choice = type === 'checkbox' || type === 'radio'
  const description = [describedBy, hint && field + '-hint', error && field + '-error'].filter(Boolean).join(' ')
  const style = choice ? 'size-5 shrink-0 accent-primary' : 'control'
  const Icon = visible ? EyeOff : Eye
  return <div className="grid min-w-0 gap-1">
    <div className={choice ? 'flex min-h-11 flex-row-reverse items-center justify-end gap-3' : 'grid min-w-0 gap-1'}>
      <label className="font-medium" htmlFor={field}>{label}{required && <span aria-hidden className="text-error"> *</span>}</label>
      <div className="relative min-w-0">
        <Control id={field} type={password && visible ? 'text' : type} required={required} disabled={disabled}
          aria-invalid={error ? true : undefined} aria-describedby={description || undefined}
          className={`${style} ${password ? 'pe-12' : ''} ${className}`} {...props} />
        {password && <Button disabled={disabled} variant="ghost" size="icon" className="absolute end-0.5 top-0.5"
          aria-label={t(visible ? 'hide' : 'show')} startIcon={<Icon size={18} />}
          onClick={() => setVisible(!visible)} />}
      </div>
    </div>
    {hint && <small id={field + '-hint'} className="text-sm text-muted">{hint}</small>}
    {error && <ErrorMessage id={field + '-error'}>{error.message || error}</ErrorMessage>}
  </div>
}

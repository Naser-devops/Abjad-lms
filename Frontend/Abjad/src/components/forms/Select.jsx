import Input from './Input'

export default function Select({ options = [], children, ...props }) {
  return <Input as="select" {...props}>
    {children ?? options.map(({ value, label, disabled }) =>
      <option key={value} value={value} disabled={disabled}>{label}</option>)}
  </Input>
}

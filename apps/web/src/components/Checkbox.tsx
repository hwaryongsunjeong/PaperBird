import styled from '@emotion/styled';
const Label = styled.label`
  display: inline-flex;
  align-items: center;
  gap: var(--pb-size-8);
  input {
    margin: 0;
    width: var(--pb-size-20);
    height: var(--pb-size-20);
    accent-color: var(--pb-brand);
  }
`;
export function Checkbox({
  label,
  defaultChecked,
}: {
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <Label>
      <input type="checkbox" defaultChecked={defaultChecked} />
      {label}
    </Label>
  );
}

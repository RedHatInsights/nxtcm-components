import {
  type ComponentProps,
  type FocusEventHandler,
  Fragment,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Badge } from '@patternfly/react-core/dist/dynamic/components/Badge';
import { Button } from '@patternfly/react-core/dist/dynamic/components/Button';
import { Divider } from '@patternfly/react-core/dist/dynamic/components/Divider';
import { FormGroup } from '@patternfly/react-core/dist/dynamic/components/Form';
import {
  InputGroup,
  InputGroupItem,
} from '@patternfly/react-core/dist/dynamic/components/InputGroup';
import {
  MenuToggle,
  type MenuToggleElement,
} from '@patternfly/react-core/dist/dynamic/components/MenuToggle';
import {
  Select as PfSelect,
  SelectGroup,
  SelectList,
  SelectOption,
} from '@patternfly/react-core/dist/dynamic/components/Select';
import { Spinner } from '@patternfly/react-core/dist/dynamic/components/Spinner';
import { Tooltip } from '@patternfly/react-core/dist/dynamic/components/Tooltip';
import { Flex } from '@patternfly/react-core/dist/dynamic/layouts/Flex';
import RedoIcon from '@patternfly/react-icons/dist/esm/icons/redo-icon';

import { useOptionalRosaHcpWizardStrings } from '../../../stringsProvider/RosaHcpWizardStringsContext';
import { HelperText, helperTextId } from '../HelperText';
import { LabelHelp } from '../LabelHelp';
import { getStatus } from '../Select/selectFieldUtils';
import {
  findOptionByValue,
  optionContainsValue,
  toDisplayString,
  toggleValuesFromPfSelectId,
} from '../Select/SelectOptions';
import {
  extractOptionValue,
  type Option,
  type OptionGroup,
  type OptionType,
} from '../Select/SelectTypes';
import { useMultiSelectDerived } from './useMultiSelectDerived';

/** Stable fallback when `value` is null/undefined so hook deps stay referentially stable. */
const EMPTY_MULTISELECT_VALUE: never[] = [];

export interface MultiSelectProps<T = unknown> {
  /** Stable field id (toggle and listbox wiring). */
  id: string;
  /** When set, wraps the control in a {@link FormGroup} with this label. */
  label?: string;
  placeholder?: string;
  labelHelp?: ReactNode;
  labelHelpTitle?: string;
  helperText?: ReactNode;
  errorMessage?: ReactNode | string;
  isError?: boolean;
  isRequired?: boolean;
  isDisabled?: boolean;
  /**
   * Selected values (one entry per chosen option; matches each option’s `value` / `keyPath` keying).
   */
  value: T[] | null | undefined;
  /** Called when the user toggles options in the menu. */
  onChange: (next: T[]) => void;
  /** Fires when the menu toggle loses focus (e.g. react-hook-form `field.onBlur`). */
  onBlur?: FocusEventHandler<HTMLElement>;
  /** Use `keyPath` when option values are objects and selection is compared via a nested field. */
  keyPath?: string;
  options?: (Option<T> | string | number)[];
  optionGroups?: OptionGroup<T>[];
  /** Heading level for option group labels; match the surrounding page headings. */
  groupHeadingLevel?: ComponentProps<typeof SelectGroup>['labelHeadingLevel'];
  isFill?: boolean;
  /** Invoked when the refresh control is pressed. */
  onRefresh?: () => void;
  isLoading?: boolean;
  /** Copy for the empty menu state. */
  noResultsText?: string;
  isSuccess?: boolean;
  successMessage?: ReactNode | string;
  /** Fires when the dropdown menu opens or closes (after internal `open` updates). */
  onMenuOpenChange?: (isOpen: boolean) => void;
  /** Optional max height for the dropdown list. */
  maxMenuHeight?: string;
  'data-testid'?: string;
  /**
   * When `true` (default), follows PatternFly checkbox select: toggle shows {@link placeholderText} plus a count {@link Badge}.
   * When `false`, one selection shows its label; multiple show "N selected".
   */
  checkboxMenuToggle?: boolean;
  /** Passed to the count badge for screen readers (checkbox menu toggle). */
  badgeScreenReaderText?: string;
  /** Optional accessible name for the menu toggle (e.g. when using checkbox + badge layout). */
  menuToggleAriaLabel?: string;
}

export function MultiSelect<T = unknown>(props: MultiSelectProps<T>) {
  const { controls } = useOptionalRosaHcpWizardStrings();
  const {
    id,
    label,
    placeholder,
    labelHelp,
    labelHelpTitle,
    helperText,
    errorMessage,
    isError,
    isRequired,
    isDisabled,
    value: valueProp,
    onChange,
    onBlur,
    keyPath = 'value',
    options,
    optionGroups,
    groupHeadingLevel,
    isFill = true,
    onRefresh,
    isLoading,
    noResultsText = controls.noResults,
    isSuccess,
    successMessage,
    onMenuOpenChange,
    maxMenuHeight,
    'data-testid': dataTestId,
    checkboxMenuToggle = true,
    badgeScreenReaderText,
    menuToggleAriaLabel,
  } = props;

  const disabled = isDisabled;

  if (optionGroups && options) {
    throw new Error(controls.multiSelectOptionsConflict);
  }

  const value = useMemo<T[]>(() => valueProp ?? EMPTY_MULTISELECT_VALUE, [valueProp]);

  const { normalizedFlat, normalizedGroups, flatForLookup, hasGroups } = useMultiSelectDerived<T>({
    options,
    optionGroups,
    keyPath,
  });

  const [open, setOpen] = useState(false);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const tooltipTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showTooltip = useCallback(() => {
    clearTimeout(tooltipTimerRef.current);
    tooltipTimerRef.current = setTimeout(() => setTooltipVisible(true), 300);
  }, []);
  const hideTooltip = useCallback(() => {
    clearTimeout(tooltipTimerRef.current);
    setTooltipVisible(false);
  }, []);

  useEffect(() => {
    return () => clearTimeout(tooltipTimerRef.current);
  }, []);

  useEffect(() => {
    onMenuOpenChange?.(open);
  }, [open, onMenuOpenChange]);

  const selectedMenuIds = useMemo(() => {
    const ids: string[] = [];
    for (const v of value) {
      const opt = findOptionByValue(flatForLookup, v, keyPath);
      if (opt?.id != null && opt.id !== '') {
        ids.push(String(opt.id));
      }
    }
    return ids;
  }, [value, flatForLookup, keyPath]);

  const placeholderText =
    placeholder ?? (label?.length ? controls.selectLabel(label) : controls.selectOptions);
  const selectedCount = controls.selectedCount;

  const legacyToggleLabel = useMemo(() => {
    if (value.length === 0) {
      return '';
    }
    if (value.length === 1) {
      const opt = findOptionByValue(flatForLookup, value[0], keyPath);
      return opt ? toDisplayString(opt.label) || toDisplayString(opt.value) : '';
    }
    return selectedCount(value.length);
  }, [value, flatForLookup, keyPath, selectedCount]);

  const showCountBadge = checkboxMenuToggle && value.length > 0;

  const toggleMainText = useMemo(() => {
    if (isLoading && value.length === 0) {
      return controls.loading;
    }
    if (checkboxMenuToggle) {
      return placeholderText;
    }
    return legacyToggleLabel || placeholderText;
  }, [
    isLoading,
    value.length,
    checkboxMenuToggle,
    placeholderText,
    legacyToggleLabel,
    controls.loading,
  ]);

  const toggleBadge = showCountBadge ? (
    <Badge id={`${id}-count`} screenReaderText={badgeScreenReaderText}>
      {value.length}
    </Badge>
  ) : undefined;

  const handleToggle = useCallback(() => setOpen((o) => !o), []);

  const onPfSelect = useCallback(
    (_event: MouseEvent<Element> | undefined, val: unknown) => {
      const next = toggleValuesFromPfSelectId(
        value,
        extractOptionValue(val),
        flatForLookup,
        keyPath
      );
      if (next != null) {
        onChange(next);
      }
    },
    [flatForLookup, value, keyPath, onChange]
  );

  const renderSelectOptionRow = (opt: OptionType<T>, optId: string) => {
    const isAriaDisabled = Boolean(opt.ariaDisabled);
    const rowSelected = optionContainsValue(opt, value, keyPath);
    return (
      <SelectOption
        id={optId}
        key={optId}
        value={optId}
        title={typeof opt.title === 'string' && opt.title ? opt.title : undefined}
        description={
          !isAriaDisabled && typeof opt.description === 'string' ? opt.description : undefined
        }
        isDisabled={Boolean(opt.disabled) && !isAriaDisabled}
        isAriaDisabled={isAriaDisabled}
        tooltipProps={isAriaDisabled ? opt.tooltipProps : undefined}
        hasCheckbox
        isSelected={rowSelected}
      >
        {toDisplayString(opt.label) || toDisplayString(opt.value)}
      </SelectOption>
    );
  };

  const renderMenuBody = () => {
    if (isLoading) {
      return (
        <SelectList id={`${id}-listbox`} aria-label={label || placeholderText}>
          <SelectOption id={`${id}-loading`} isDisabled value="loading">
            <Flex
              alignItems={{ default: 'alignItemsCenter' }}
              spaceItems={{ default: 'spaceItemsSm' }}
            >
              <Spinner size="sm" />
              {controls.loading}
            </Flex>
          </SelectOption>
        </SelectList>
      );
    }

    if (hasGroups) {
      const groups = normalizedGroups ?? [];
      const toRender = groups.filter((g) => g.options.length > 0);
      if (toRender.length === 0) {
        return (
          <SelectList id={`${id}-listbox`} aria-label={label || placeholderText}>
            <SelectOption id={`${id}-no-results`} isAriaDisabled value="no-results">
              {noResultsText}
            </SelectOption>
          </SelectList>
        );
      }
      return (
        <>
          {toRender.map((group, index) => (
            <Fragment key={group.label}>
              {index > 0 ? <Divider /> : null}
              <SelectGroup label={group.label} labelHeadingLevel={groupHeadingLevel}>
                <SelectList aria-label={`${label || placeholderText}: ${group.label}`}>
                  {group.options.map((opt: OptionType<T>, optIdx: number) =>
                    renderSelectOptionRow(opt, opt.id || `option-${group.label}-${optIdx}`)
                  )}
                </SelectList>
              </SelectGroup>
            </Fragment>
          ))}
        </>
      );
    }

    const flatOpts = normalizedFlat ?? [];
    if (flatOpts.length === 0) {
      return (
        <SelectList id={`${id}-listbox`} aria-label={label || placeholderText}>
          <SelectOption id={`${id}-empty`} isAriaDisabled value="empty">
            {noResultsText}
          </SelectOption>
        </SelectList>
      );
    }

    return (
      <SelectList id={`${id}-listbox`} aria-label={label || placeholderText}>
        {flatOpts.map((opt, idx) => renderSelectOptionRow(opt, opt.id || `opt-${idx}`))}
      </SelectList>
    );
  };

  const describedBy = helperTextId({
    id,
    errorMessage,
    helperText,
    isError,
    isSuccess,
    successMessage,
  });

  const toggleLabelledBy =
    label && !menuToggleAriaLabel
      ? [`${id}-label`, `${id}-toggle-text`, ...(showCountBadge ? [`${id}-count`] : [])].join(' ')
      : undefined;

  /** Full text for the PF tooltip — matches the visible toggle text. */
  const tooltipContent =
    isLoading && value.length === 0 ? controls.loading : legacyToggleLabel || placeholderText;

  const plainToggle = (toggleRef: React.Ref<MenuToggleElement>) => (
    <Tooltip
      content={tooltipContent}
      aria="none"
      trigger="manual"
      isVisible={tooltipVisible && !open}
    >
      <MenuToggle
        id={id}
        ref={toggleRef}
        onClick={handleToggle}
        onBlur={(e: React.FocusEvent<HTMLElement>) => {
          hideTooltip();
          onBlur?.(e);
        }}
        onFocus={showTooltip}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        isExpanded={open}
        isDisabled={!!disabled}
        aria-haspopup="menu"
        isFullWidth
        isPlaceholder={checkboxMenuToggle && toggleMainText === placeholderText}
        status={getStatus(!!isError, !!isSuccess)}
        aria-label={menuToggleAriaLabel}
        aria-labelledby={toggleLabelledBy}
        aria-describedby={describedBy || undefined}
        aria-invalid={isError || undefined}
        badge={toggleBadge}
      >
        <span id={`${id}-toggle-text`}>{toggleMainText}</span>
      </MenuToggle>
    </Tooltip>
  );

  const selectBlock = (
    <InputGroup>
      <InputGroupItem isFill={isFill}>
        <PfSelect
          id={`${id}-menu`}
          role="menu"
          isOpen={open}
          selected={selectedMenuIds}
          onSelect={onPfSelect}
          onOpenChange={setOpen}
          shouldFocusToggleOnSelect={false}
          toggle={plainToggle}
          maxMenuHeight={maxMenuHeight}
          data-testid={dataTestId}
        >
          {renderMenuBody()}
        </PfSelect>
      </InputGroupItem>
      {onRefresh ? (
        <InputGroupItem>
          <Button
            variant="control"
            aria-label={controls.refresh}
            data-testid="multiselect-refresh"
            onClick={onRefresh}
            icon={isLoading ? <Spinner size="sm" /> : <RedoIcon />}
            isDisabled={!!disabled || !!isLoading}
          />
        </InputGroupItem>
      ) : null}
    </InputGroup>
  );

  const labelHelpEl =
    labelHelp || labelHelpTitle ? (
      <LabelHelp id={id} labelHelp={labelHelp} labelHelpTitle={labelHelpTitle} />
    ) : undefined;

  const inner = (
    <>
      {selectBlock}
      <HelperText
        id={id}
        errorMessage={errorMessage}
        helperText={helperText}
        isError={isError}
        isDisabled={disabled}
        isSuccess={isSuccess}
        successMessage={successMessage}
      />
    </>
  );

  if (!label) {
    return inner;
  }

  return (
    <FormGroup
      id={`${id}-form-group`}
      fieldId={id}
      label={<span id={`${id}-label`}>{label}</span>}
      isRequired={isRequired}
      labelHelp={labelHelpEl}
    >
      {inner}
    </FormGroup>
  );
}

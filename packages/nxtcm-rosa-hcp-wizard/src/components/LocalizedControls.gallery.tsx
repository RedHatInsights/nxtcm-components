import React, { useState } from 'react';

import { Form } from '@patternfly/react-core/dist/dynamic/components/Form';

import { RosaHcpWizardStringsProvider } from '../stringsProvider/RosaHcpWizardStringsContext';
import ExternalLink from './ExternalLink';
import { LabelHelp } from './Fields/LabelHelp';
import { MultiSelect } from './Fields/MultiSelect';
import { NumberInput } from './Fields/NumberInput';
import { Select } from './Fields/Select';
import { TextInput } from './Fields/TextInput';
import PopoverHint from './PopoverHint';
import PopoverHintWithTitle from './PopoverHintWithTitle';

const translations = {
  controls: {
    noResults: 'Sin resultados',
    clearSelection: 'Borrar selección',
    loading: 'Cargando...',
    selectLabel: (label: string): string => `Elegir [${label}]`,
    selectOption: 'Elegir una opción',
    selectOptions: 'Elegir opciones',
    selectedCount: (count: number): string => `Elegidos: ${count}`,
    refresh: 'Actualizar',
    hidePassword: 'Ocultar clave',
    showPassword: 'Mostrar clave',
    enterLabel: (label: string): string => `Introducir [${label}]`,
    moreInfo: 'Más datos',
    error: 'Fallo',
    moreInformation: 'Más información',
    help: 'ayuda',
    close: 'Cerrar',
    minus: 'Menos',
    plus: 'Más',
    moreInformationOn: (title: string): string => `Acerca de [${title}]`,
    newWindowOrTab: '(ventana nueva)',
  },
};

export interface LocalizedControlsGalleryProps {
  mode?: 'translated' | 'default' | 'explicit' | 'loading';
}

export function LocalizedControlsGallery({
  mode = 'translated',
}: LocalizedControlsGalleryProps): React.ReactElement {
  const [selected, setSelected] = useState<string | number | undefined>('one');
  const contents = (
    <Form>
      <Select
        id="select"
        label="Region"
        value={undefined}
        onChange={() => {}}
        options={[]}
        onRefresh={() => {}}
        isLoading={mode === 'loading'}
        placeholder={mode === 'explicit' ? 'Custom select' : undefined}
        noResultsText={mode === 'explicit' ? 'Custom empty' : undefined}
      />
      <Select
        id="clear"
        label="Subnet"
        value={selected}
        onChange={setSelected}
        options={['one']}
        isTypeAhead
      />
      <MultiSelect
        id="multi"
        label="Zones"
        value={[]}
        onChange={() => {}}
        options={[]}
        onRefresh={() => {}}
        isLoading={mode === 'loading'}
      />
      <TextInput
        id="secret"
        label="Password"
        isSecret
        showSecretButton
        placeholder={mode === 'explicit' ? 'Custom placeholder' : undefined}
        ariaLabelShowPassword={mode === 'explicit' ? 'Custom show' : undefined}
        ariaLabelHidePassword={mode === 'explicit' ? 'Custom hide' : undefined}
      />
      <NumberInput id="number" label="Count" />
      <MultiSelect
        id="multi-count"
        label="Selected zones"
        value={['one', 'two']}
        onChange={() => {}}
        options={['one', 'two']}
        checkboxMenuToggle={false}
      />
      <LabelHelp
        id="help"
        labelHelp="Help body"
        moreInfo={mode === 'explicit' ? 'Custom help' : undefined}
        useButton
      />
      <PopoverHint hint="Hint" />
      <PopoverHint hint="Error hint" isError />
      <PopoverHint hint="Custom hint" buttonAriaLabel="Custom hint button" />
      <PopoverHintWithTitle title="Original Title" bodyContent="Details" />
      <ExternalLink href="https://example.com">Link</ExternalLink>
      <ExternalLink href="https://example.com" noTarget>
        Same window
      </ExternalLink>
    </Form>
  );
  return mode === 'default' ? (
    contents
  ) : (
    <RosaHcpWizardStringsProvider strings={translations}>{contents}</RosaHcpWizardStringsProvider>
  );
}

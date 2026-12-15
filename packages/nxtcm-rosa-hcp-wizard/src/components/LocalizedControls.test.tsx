import React from 'react';
import { renderToString } from 'react-dom/server';

import { defaultRosaHcpWizardStrings } from '../stringsProvider/rosaHcpWizardStrings.defaults';
import { RosaHcpWizardStringsProvider } from '../stringsProvider/RosaHcpWizardStringsContext';
import { MultiSelect } from './Fields/MultiSelect';
import { Select } from './Fields/Select';

describe('localized control configuration', () => {
  it('preserves English formatter casing', () => {
    expect(defaultRosaHcpWizardStrings.controls.selectLabel('Region')).toBe('Select the region');
    expect(defaultRosaHcpWizardStrings.controls.enterLabel('Password')).toBe('Enter the password');
  });

  it('translates configuration errors and retains standalone defaults', () => {
    const select = (
      <Select id="select" value={undefined} onChange={() => {}} options={[]} optionGroups={[]} />
    );
    const multi = (
      <MultiSelect id="multi" value={[]} onChange={() => {}} options={[]} optionGroups={[]} />
    );
    expect(() => renderToString(select)).toThrow(
      defaultRosaHcpWizardStrings.controls.selectOptionsConflict
    );
    expect(() => renderToString(multi)).toThrow(
      defaultRosaHcpWizardStrings.controls.multiSelectOptionsConflict
    );
    const strings = {
      controls: {
        selectOptionsConflict: 'Select conflict',
        multiSelectOptionsConflict: 'Multi conflict',
      },
    };
    expect(() =>
      renderToString(
        <RosaHcpWizardStringsProvider strings={strings}>{select}</RosaHcpWizardStringsProvider>
      )
    ).toThrow('Select conflict');
    expect(() =>
      renderToString(
        <RosaHcpWizardStringsProvider strings={strings}>{multi}</RosaHcpWizardStringsProvider>
      )
    ).toThrow('Multi conflict');
  });
});

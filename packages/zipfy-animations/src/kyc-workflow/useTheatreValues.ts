'use client';

import { useEffect, useState } from 'react';
import type { ISheetObject } from '@theatre/core';

export function useTheatreValues<T extends ISheetObject<any>>(sheetObj: T): T['value'] {
  const [values, setValues] = useState<T['value']>(sheetObj.value);

  useEffect(() => {
    setValues(sheetObj.value);
    return sheetObj.onValuesChange(setValues);
  }, [sheetObj]);

  return values;
}

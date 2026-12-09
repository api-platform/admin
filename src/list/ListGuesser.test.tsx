import React from 'react';
import { jest } from '@jest/globals';
import { AdminContext } from 'react-admin';
import type { AuthProvider } from 'react-admin';
import { Resource } from '@api-platform/api-doc-parser';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import ListGuesser from './ListGuesser.js';
import SchemaAnalyzerContext from '../introspection/SchemaAnalyzerContext.js';
import schemaAnalyzer from '../hydra/schemaAnalyzer.js';
import type {
  ApiPlatformAdminDataProvider,
  ApiPlatformAdminRecord,
  SchemaAnalyzer,
} from '../types.js';

import { API_FIELDS_DATA } from '../__fixtures__/parsedData.js';

const dataProvider: ApiPlatformAdminDataProvider = {
  getList: <RecordType extends ApiPlatformAdminRecord>() =>
    Promise.resolve({
      data: [
        { id: '/users/123', fieldA: 'fieldA value' },
      ] as unknown as RecordType[],
      total: 1,
    }),
  getOne: <RecordType extends ApiPlatformAdminRecord>() =>
    Promise.resolve({ data: { id: 'id' } } as { data: RecordType }),
  getMany: () => Promise.resolve({ data: [] }),
  getManyReference: () => Promise.resolve({ data: [], total: 0 }),
  update: <RecordType extends ApiPlatformAdminRecord>() =>
    Promise.resolve({ data: { id: 'id' } } as { data: RecordType }),
  updateMany: () => Promise.resolve({ data: [] }),
  create: <RecordType extends ApiPlatformAdminRecord>() =>
    Promise.resolve({ data: { id: 'id' } } as { data: RecordType }),
  delete: <RecordType extends ApiPlatformAdminRecord>() =>
    Promise.resolve({ data: { id: 'id' } } as { data: RecordType }),
  deleteMany: () => Promise.resolve({ data: [] }),
  introspect: () =>
    Promise.resolve({
      data: {
        entrypoint: 'entrypoint',
        resources: [
          new Resource('users', '/users', {
            fields: API_FIELDS_DATA,
            readableFields: API_FIELDS_DATA,
            writableFields: API_FIELDS_DATA,
            parameters: [],
          }),
        ],
      },
    }),
  subscribe: () => Promise.resolve({ data: null }),
  unsubscribe: () => Promise.resolve({ data: null }),
};

const failingSchemaAnalyzer = (error: Error): SchemaAnalyzer => ({
  ...schemaAnalyzer(),
  getOrderParametersFromSchema: () => Promise.reject(error),
  getFiltersParametersFromSchema: () => Promise.reject(error),
});

describe('<ListGuesser />', () => {
  test('renders the rows when the sort and filter metadata cannot be loaded', async () => {
    render(
      <AdminContext dataProvider={dataProvider}>
        <SchemaAnalyzerContext.Provider
          value={failingSchemaAnalyzer(new TypeError('Failed to fetch'))}>
          <ListGuesser resource="users" />
        </SchemaAnalyzerContext.Provider>
      </AdminContext>,
    );

    expect(await screen.findByText('fieldA value')).toBeInTheDocument();
  });

  test('logs out when the metadata request is denied', async () => {
    const error = Object.assign(new Error('Forbidden'), { status: 403 });
    const logout = jest.fn(() => Promise.resolve());
    const authProvider: AuthProvider = {
      login: () => Promise.resolve(),
      logout,
      checkAuth: () => Promise.resolve(),
      checkError: (e) => (e === error ? Promise.reject(e) : Promise.resolve()),
      getPermissions: () => Promise.resolve(),
    };

    render(
      <AdminContext dataProvider={dataProvider} authProvider={authProvider}>
        <SchemaAnalyzerContext.Provider value={failingSchemaAnalyzer(error)}>
          <ListGuesser resource="users" />
        </SchemaAnalyzerContext.Provider>
      </AdminContext>,
    );

    await waitFor(() => {
      expect(logout).toHaveBeenCalled();
    });
  });
});

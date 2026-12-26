import { Fs } from '@wollybeard/kit'
import { Effect } from 'effect'
import { afterEach, expect, test, vi } from 'vitest'
import { createConfig } from '../config/config.js'
import { validateGraphQLSPConfiguration } from './graphqlsp.js'

afterEach(() => {
  vi.restoreAllMocks()
})

const validate = (tsconfig: string) =>
  Effect.runPromise(
    createConfig({
      currentWorkingDirectory: '/project/',
      schema: { type: 'sdl', sdl: 'type Query { ok: Boolean }' },
      outputSDL: false,
      format: false,
      lint: { missingGraphqlSP: true },
    }).pipe(
      Effect.flatMap(validateGraphQLSPConfiguration),
      Effect.provide(Fs.Memory.layer({ '/project/tsconfig.json': tsconfig })),
    ),
  )

test('recognizes GraphQLSP when path aliases contain comment delimiters', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  await validate(`{
    "compilerOptions": {
      "paths": { "~/*": ["./src/*"] },
      /* GraphQL plugin */
      "plugins": [{ "name": "@0no-co/graphqlsp", "schema": "./schema.graphql" }]
    }
  }`)
  expect(warn).not.toHaveBeenCalled()
})

test('warns about malformed JSON instead of using a partial configuration', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  await validate('{"compilerOptions": { "plugins": [] }')
  expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('Could not parse tsconfig.json'))
})

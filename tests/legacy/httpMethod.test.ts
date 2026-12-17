import { expect, test, vitest } from 'vitest'
import { gql, GraphQLClient } from '../../src/entrypoints/main.js'
import type { RequestConfig } from '../../src/legacy/helpers/types.js'
import { CONTENT_TYPE_HEADER, statusCodes } from '../../src/lib/http.js'

test(`mutation forces a POST method even if input wants GET for query`, async () => {
  const fetch = vitest.fn().mockImplementation((_: string, requestConfig: RequestConfig) => {
    expect(requestConfig.method).toBe(`POST`)
    return new Response(JSON.stringify({ data: { a: { result: `ok` } } }), {
      headers: new Headers({ [CONTENT_TYPE_HEADER]: `application/json; charset=utf-8` }),
      status: statusCodes.success,
    })
  })
  const client = new GraphQLClient(`https://foobar`, { fetch, method: `GET` })
  const document = gql`
    mutation {
      a {
        result
      }
    }
  `
  await client.request(document)
  expect(fetch.mock.calls.length).toBe(1)
})

test(`batch with a mutation forces a POST method even if input wants GET`, async () => {
  const fetch = vitest.fn().mockImplementation((url: string, init: RequestInit) => {
    // Like a real fetch, this throws "Request with GET/HEAD method cannot have body." for a GET with a body.
    new Request(url, init)
    expect(init.method).toBe(`POST`)
    expect(init).not.toHaveProperty(`fetch`)
    return new Response(JSON.stringify([{ data: { a: { result: `ok` } } }, { data: { a: { result: `ok` } } }]), {
      headers: new Headers({ [CONTENT_TYPE_HEADER]: `application/json; charset=utf-8` }),
      status: statusCodes.success,
    })
  })
  const client = new GraphQLClient(`https://foobar`, { fetch, method: `GET` })
  await client.batchRequests([
    { document: `{ a { result } }` },
    { document: `mutation { a { result } }` },
  ])
  expect(fetch.mock.calls.length).toBe(1)
})

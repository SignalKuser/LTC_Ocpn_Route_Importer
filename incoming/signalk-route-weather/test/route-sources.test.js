'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')
const { routeOrigin, routesForSource, canAdoptFreeboardRoute, isGpxSource } = require('../public/route-tools')

const resources = [
  ['opencpn-id', { opencpnRouteGuid: 'original-route-id' }],
  ['qtvlm-id', { importSource: 'qtVlm' }],
  ['blocked-route-3', { fairway: 'Nieuwe Kanaal' }],
  ['freeboard-id', {}],
  ['other-id', {}]
]
const routes = resources.map(([id, properties]) => ({
  id, origin: routeOrigin({ feature: { properties } }), name: 'Nieuwe Kanaal'
}))
const savedIds = new Set(['freeboard-id', 'blocked-route-3', 'opencpn-id'])

test('only recognised direct imports appear under Signal K', () => {
  assert.deepEqual(routesForSource(routes, 'signalk', savedIds).map(({ id }) => id), ['opencpn-id', 'qtvlm-id'])
})

test('Freeboard shows adopted routes by ID and excludes known blockage entries', () => {
  assert.deepEqual(routes.filter(canAdoptFreeboardRoute).map(({ id }) => id), ['freeboard-id', 'other-id'])
  const renamedRoutes = routes.map((route) => route.id === 'freeboard-id' ? { ...route, name: 'New name' } : route)
  assert.deepEqual(routesForSource(renamedRoutes, 'freeboard', savedIds), [
    { id: 'freeboard-id', origin: 'Freeboard', name: 'New name' }
  ])
})

test('neither GPX source accepts routes from the Signal K list', () => {
  for (const source of ['gpx-win', 'gpx-pi']) {
    assert.equal(isGpxSource(source), true)
    assert.deepEqual(routesForSource(routes, source, savedIds), [])
  }
})

test('AvNav keeps the routes from its own server', () => {
  const avnavRoutes = [{ id: 'avnav:trip.gpx', origin: 'AvNav' }]
  assert.deepEqual(routesForSource(avnavRoutes, 'avnav', savedIds), avnavRoutes)
})

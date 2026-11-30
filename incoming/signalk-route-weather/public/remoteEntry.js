// Signal K loads a federation container and passes its React share scope to init.
(() => {
  'use strict'

  let shareScope
  const senderRelease = 'https://github.com/SignalKuser/LTC_Ocpn_Route_Importer/releases/tag/v.1.1.44'

  window.signalk_route_weather = {
    init(scope) { shareScope = scope },
    async get(moduleName) {
      if (moduleName !== './PluginConfigurationPanel') {
        throw new Error(`Unknown Signal K component: ${moduleName}`)
      }

      const hostReact = globalThis.__SK_REACT__
      let React = hostReact?.default ?? hostReact
      if (!React?.createElement) {
        const entries = Object.values(shareScope?.react ?? {})
        const sharedReact = entries.find((entry) => entry.loaded) ?? entries[0]
        if (!sharedReact) throw new Error('Signal K did not provide React to the configuration panel')
        const module = (await sharedReact.get())()
        React = module.default ?? module
      }
      const { createElement: h, useEffect, useState } = React

      function PluginConfigurationPanel({ configuration, save }) {
        const savedEnabled = configuration?.qtVlmEnabled === true
        const [enabled, setEnabled] = useState(savedEnabled)
        const [avnavAddress, setAvnavAddress] = useState(configuration?.avnavAddress || '')
        const [avnavError, setAvnavError] = useState('')
        const [avnavLoading, setAvnavLoading] = useState(configuration?.avnavAddress === undefined)
        useEffect(() => setEnabled(savedEnabled), [savedEnabled])
        useEffect(() => {
          if (configuration?.avnavAddress !== undefined) {
            setAvnavAddress(configuration.avnavAddress)
            setAvnavLoading(false)
            return
          }
          setAvnavLoading(true)
          setAvnavError('')
          const controller = new AbortController()
          fetch('/plugins/signalk-route-weather/avnav', { signal: controller.signal })
            .then(async (response) => {
              if (!response.ok) throw new Error(`AvNav settings: HTTP ${response.status}`)
              const result = await response.json()
              setAvnavAddress(result.address || '')
            })
            .catch((error) => { if (error.name !== 'AbortError') setAvnavError(error.message) })
            .finally(() => { if (!controller.signal.aborted) setAvnavLoading(false) })
          return () => controller.abort()
        }, [configuration?.avnavAddress])

        return h('form', {
          onSubmit(event) {
            event.preventDefault()
            save({ ...configuration, qtVlmEnabled: enabled, avnavAddress: avnavAddress.trim() })
          }
        },
        h('p', null,
          'Direct route import from OpenCPN requires the external Signal K Route Sender. ',
          h('a', { href: senderRelease, target: '_blank', rel: 'noopener noreferrer' }, 'Download on GitHub')),
        h('p', null, h('label', null,
          h('input', { type: 'checkbox', checked: enabled, onChange: (event) => setEnabled(event.target.checked) }),
          ' Enable qtVlm receiver (port 5555)')),
        h('p', null, h('label', null,
          'AvNav address including port',
          h('input', { type: 'url', value: avnavAddress, placeholder: 'http://localhost:8080', className: 'form-control',
            onChange: (event) => setAvnavAddress(event.target.value) }))),
        h('p', { style: { fontSize: '0.9em' } }, 'The same AvNav address can be configured on page 3 of the web app, below qtVlm. OpenCPN is optional; its external sender is needed only for direct OpenCPN imports.'),
        avnavError ? h('p', { role: 'alert' }, avnavError) : null,
        h('button', { type: 'submit', className: 'btn btn-primary', disabled: avnavLoading || Boolean(avnavError) }, 'Save Configuration'))
      }

      return () => ({ default: PluginConfigurationPanel })
    }
  }
})()

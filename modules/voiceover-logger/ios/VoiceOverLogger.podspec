Pod::Spec.new do |s|
  s.name           = 'VoiceOverLogger'
  s.version        = '1.0.0'
  s.summary        = 'Development-only VoiceOver focus, announcement, status and scroll status observer for the RN #60838 reproducer.'
  s.description    = s.summary
  s.license        = 'MIT'
  s.author         = 'rn-voiceover-scrollview-repro'
  s.homepage       = 'https://github.com/react/react-native/issues/60838'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }
end

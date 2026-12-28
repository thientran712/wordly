import Speech

/// Chính sách quyền riêng tư: giọng nói nhận dạng TRÊN MÁY khi iOS hỗ trợ ngôn
/// ngữ đó (tiếng Anh trên hầu hết iPhone đời mới); chỉ khi máy không hỗ trợ
/// (vd. một số máy với tiếng Việt) mới để iOS dùng máy chủ nhận dạng của Apple.
/// Dùng chung cho luyện nói (SpeechManager) và dịch bằng giọng nói (DictationManager).
enum SpeechRecognitionPolicy {
    static func requiresOnDevice(supportsOnDevice: Bool) -> Bool { supportsOnDevice }

    static func makeRequest(for recognizer: SFSpeechRecognizer?) -> SFSpeechAudioBufferRecognitionRequest {
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.shouldReportPartialResults = true
        request.requiresOnDeviceRecognition = requiresOnDevice(supportsOnDevice: recognizer?.supportsOnDeviceRecognition ?? false)
        return request
    }
}

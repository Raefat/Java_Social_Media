package com.socialmedia.controller;

import com.socialmedia.dto.Dtos;
import com.socialmedia.service.ChatService;
import com.socialmedia.service.UserService;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;
    private final UserService userService;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatController(ChatService chatService, UserService userService,
                          SimpMessagingTemplate messagingTemplate) {
        this.chatService = chatService;
        this.userService = userService;
        this.messagingTemplate = messagingTemplate;
    }

    /** Real-time path: client SENDs to /app/chat.send; both parties receive on /user/queue/messages. */
    @MessageMapping("/chat.send")
    public void sendViaWebSocket(@Payload Dtos.SendMessageRequest req, Principal principal) {
        deliver(principal.getName(), req);
    }

    /** REST fallback for the same operation. */
    @PostMapping("/send")
    public Dtos.MessageDto sendViaRest(@Valid @RequestBody Dtos.SendMessageRequest req, Principal principal) {
        return deliver(principal.getName(), req);
    }

    private Dtos.MessageDto deliver(String senderUsername, Dtos.SendMessageRequest req) {
        Dtos.MessageDto dto = chatService.send(senderUsername, req);
        String recipientUsername = userService.getById(req.recipientId()).getUsername();
        messagingTemplate.convertAndSendToUser(recipientUsername, "/queue/messages", dto);
        messagingTemplate.convertAndSendToUser(senderUsername, "/queue/messages", dto);
        return dto;
    }

    @GetMapping("/conversations")
    public List<Dtos.ConversationDto> conversations(Principal principal) {
        return chatService.conversations(principal.getName());
    }

    @GetMapping("/messages/{userId}")
    public List<Dtos.MessageDto> messages(@PathVariable Long userId, Principal principal) {
        return chatService.conversation(principal.getName(), userId);
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(Principal principal) {
        return Map.of("count", chatService.unreadTotal(principal.getName()));
    }
}

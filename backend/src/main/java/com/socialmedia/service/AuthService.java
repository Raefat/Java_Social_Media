package com.socialmedia.service;

import com.socialmedia.dto.Dtos;
import com.socialmedia.entity.User;
import com.socialmedia.exception.ApiException;
import com.socialmedia.repository.UserRepository;
import com.socialmedia.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    public Dtos.AuthResponse register(Dtos.RegisterRequest req) {
        if (userRepository.existsByUsername(req.username())) {
            throw ApiException.badRequest("Username is already taken");
        }
        if (userRepository.existsByEmail(req.email())) {
            throw ApiException.badRequest("Email is already registered");
        }
        User user = new User();
        user.setUsername(req.username());
        user.setEmail(req.email());
        user.setPassword(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName());
        userRepository.save(user);
        return new Dtos.AuthResponse(jwtService.generateToken(user.getUsername()), UserService.toDto(user));
    }

    public Dtos.AuthResponse login(Dtos.LoginRequest req) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(req.username(), req.password()));
        } catch (BadCredentialsException e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }
        User user = userRepository.findByUsername(req.username())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password"));
        return new Dtos.AuthResponse(jwtService.generateToken(user.getUsername()), UserService.toDto(user));
    }
}

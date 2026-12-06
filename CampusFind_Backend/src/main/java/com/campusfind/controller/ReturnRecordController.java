package com.campusfind.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.campusfind.entity.ReturnRecord;
import com.campusfind.service.ReturnRecordService;

@RestController
@RequestMapping("/api/return-records")
public class ReturnRecordController {

    @Autowired
    private ReturnRecordService returnRecordService;

    @GetMapping
    public ResponseEntity<List<ReturnRecord>>
            getAllReturnRecords() {

        return ResponseEntity.ok(
                returnRecordService
                        .getAllReturnRecords()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReturnRecord>
            getReturnRecordById(
                    @PathVariable Integer id
            ) {

        return ResponseEntity.ok(
                returnRecordService
                        .getReturnRecordById(id)
        );
    }

    @GetMapping("/claim/{claimId}")
    public ResponseEntity<ReturnRecord>
            getReturnRecordByClaimId(
                    @PathVariable Integer claimId
            ) {

        return ResponseEntity.ok(
                returnRecordService
                        .getReturnRecordByClaimId(
                                claimId
                        )
        );
    }

    @PutMapping("/{id}")
    public ResponseEntity<ReturnRecord>
            updateReturnRecord(
                    @PathVariable Integer id,
                    @RequestBody
                    ReturnRecord record
            ) {

        return ResponseEntity.ok(
                returnRecordService
                        .updateReturnRecord(
                                id,
                                record
                        )
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>>
            deleteReturnRecord(
                    @PathVariable Integer id
            ) {

        returnRecordService
                .deleteReturnRecord(id);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Return record deleted successfully."
                )
        );
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>>
            handleRuntimeException(
                    RuntimeException exception
            ) {

        String message =
                exception.getMessage();

        if (
            message == null
                    || message.isBlank()
        ) {
            message =
                    "An unexpected error occurred.";
        }

        return ResponseEntity
                .badRequest()
                .body(
                        Map.of(
                                "message",
                                message
                        )
                );
    }
}
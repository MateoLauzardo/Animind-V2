import hmac
from flask import Flask, Response, jsonify, request
from app.errors import ClipServiceError, InvalidFileError, UnauthorizedError
from app.service import MAX_CLIP_BYTES




#NOTE - service is a 'clipservice' object from service.py
# cors_origins is a list of websites that may call the API from a browser, None or empty means no CORS
def create_app(service, admin_key, cors_origins=None):
    
    # instance 
    app = Flask(__name__)
    
    
    # True only if the request carries the right X-Admin-Key header.
    # compare_digest takes the same time however wrong the key is, so it can't be guessed by timing.
    def is_admin():
        given = request.headers.get("X-Admin-Key", "")
        return bool(admin_key) and hmac.compare_digest(given.encode(), admin_key.encode())

    def require_admin():
        if not is_admin():
            raise UnauthorizedError()


    # the address the request came from
    # our load balancer adds the real address at the END of X-Forwarded-For,
    # everything before it was sent by the visitor and can be fake
    def get_visitor_address():
        forwarded = request.headers.get("X-Forwarded-For", "")
        last = forwarded.split(",")[-1].strip()
        return last or request.remote_addr
    

    # runs after EVERY request, also for errors and for the OPTIONS request a browser sends first
    @app.after_request
    def add_cors_headers(response):

        if not cors_origins:
            return response

        # the answer depends on who asks, so a cache must not give one website's answer to another
        response.vary.add("Origin")

        origin = request.headers.get("Origin")

        if origin in cors_origins:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-Admin-Key"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, DELETE, OPTIONS"

        return response


    # Not a route/a decorator. "error" is an OBJECT. Whatever error that is raised from errors.py 
    @app.errorhandler(ClipServiceError)
    def handle_error(error):
        # return "error": str(self) , status code 
        return jsonify(error.to_dict()), error.status_code, error.headers
    
    
    
    @app.route("/shows", methods=["POST"])
    def create_show_route():

        require_admin()

        # reads the json body from a request
        # {"slug": "naruto", "title": "Naruto"} -> could just do two strings but we are requesting json so needs to be in that format PLUS its fragile 
        # we use json cuz its POST and post sends data in json format 
        data = request.get_json(silent=True) or {}
        
        # call service.create.show 
        # needs a slug and title from data 
        new_show_created = service.create_show(data.get("slug"), data.get("title"))
        
        return jsonify(new_show_created), 201
    
    
    
    @app.route("/shows", methods=["GET"])
    def list_shows_route():

        # .args reading from url 
        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.list_shows(limit, offset))
        
    

    @app.route('/shows/<slug>/clips', methods=["GET"])
    def list_clips_route(slug:str):
        
        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.list_clips(slug, limit, offset))
    
    
    
    # the most downloaded clips from every show
    @app.route("/clips/popular", methods=["GET"])
    def list_popular_clips_route():

        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.list_popular_clips(limit, offset))



    # /clips/search?q=episode 25
    @app.route("/clips/search", methods=["GET"])
    def search_clips_route():

        text = request.args.get("q", default="")
        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.search_clips(text, limit, offset))



    @app.route("/clips/<int:clip_id>/download", methods=["GET"])
    def download_clip_route(clip_id:int):

        clip, data = service.download_clip(clip_id, include_pending=is_admin())


        headers = {"Content-Disposition": f'attachment; filename="clip-{clip["id"]}.mp4"'}
        return Response(data, mimetype="video/mp4", headers=headers)



    # a temporary link to watch the clip
    @app.route("/clips/<int:clip_id>/preview-url", methods=["GET"])
    def preview_url_route(clip_id:int):

        return jsonify({"url": service.get_clip_preview_url(clip_id, include_pending=is_admin())})



    # a temporary link to download the clip, this counts as a download
    @app.route("/clips/<int:clip_id>/download-url", methods=["GET"])
    def download_url_route(clip_id:int):

        return jsonify({"url": service.get_clip_download_url(clip_id, include_pending=is_admin())})



    @app.route("/clips/<int:clip_id>", methods=["DELETE"])
    def delete_clip_route(clip_id:int):
        
        require_admin()

        return jsonify(service.delete_clip(clip_id))
    
    
    @app.route("/shows/<slug>/clips", methods=["POST"])
    def upload_clip_route(slug:str):
        
        
        # check BEFORE reading the file, so a blocked upload costs us almost nothing
        if not is_admin():
            service.check_upload_limit(get_visitor_address())

        # comes from request 
        title_given = request.form.get("title")
        file_given = request.files.get("file")
        
        
        if file_given is None:
            raise InvalidFileError("no file included")
        
        file_name_given = file_given.filename
        file_bytes_given = file_given.read()
        

        new_clip_created = service.upload_clip(slug, title_given, file_name_given, file_bytes_given)
        
        
        return jsonify(new_clip_created), 201
    
   
   
    @app.route("/clips/<int:clip_id>/approve", methods=["POST"])
    def approve_clip_route(clip_id:int):

        require_admin()

        return jsonify(service.approve_clip(clip_id))


    @app.route("/admin/clips/pending", methods=["GET"])
    def list_pending_clips_route():

        require_admin()

        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.list_pending_clips(limit, offset))


    # {"show_slug": "naruto", "title": "Rasengan", "storage_key": "naruto/rasengan.mp4"}
    @app.route("/admin/clips/register", methods=["POST"])
    def register_clip_route():

        require_admin()

        data = request.get_json(silent=True) or {}

        new_clip = service.register_clip(data.get("show_slug"), data.get("title"), data.get("storage_key"))

        return jsonify(new_clip), 201


    # {"storage_key": "thumbnails/shows/one-piece.jpg"}
    @app.route("/admin/shows/<slug>/thumbnail", methods=["PUT"])
    def set_show_thumbnail_route(slug:str):

        require_admin()

        data = request.get_json(silent=True) or {}

        return jsonify(service.set_show_thumbnail(slug, data.get("storage_key")))


    # {"storage_key": "thumbnails/clips/12.jpg"}
    @app.route("/admin/clips/<int:clip_id>/thumbnail", methods=["PUT"])
    def set_clip_thumbnail_route(clip_id:int):

        require_admin()

        data = request.get_json(silent=True) or {}

        return jsonify(service.set_clip_thumbnail(clip_id, data.get("storage_key")))
   
   
   
    
    @app.route("/health", methods=['GET'])
    def health_route():
                
        return jsonify({"status": "ok"}), 200
    
    
       
    
    app.config["MAX_CONTENT_LENGTH"] = MAX_CLIP_BYTES
    @app.errorhandler(413)
    def handle_too_large(error):
        
        return jsonify({"error": "file too large"}), 413
       
    
       
    
    return app 